import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { InspeccionSST } from '../../models/sst.models';
import { StorageQuotaError, StorageService } from '../../services/storage.service';

import { buildSyncBatch } from './sync.batch';
import { aplicarAcuse, parseSyncReceipt, SyncError } from './sync.receipt';
import type { SyncErrorCode } from './sync.receipt';
import { obtenerLotesSync, procesarAcuse, registrarLoteSync } from './sync.storage';
import { MAX_RECEIPT_BYTES } from './sync.types';
import type { SyncBatchRecord, SyncReceipt } from './sync.types';

const BATCH_ID = 'batch-1';
const REVISION = '2026-01-10T09:00:00.000Z';
const PROCESSED_AT = '2026-01-10T11:00:00.000Z';

const crearInspeccion = (overrides: Partial<InspeccionSST> = {}): InspeccionSST => ({
  id: 'insp-1',
  codigoReporte: 'SST-2026-001',
  empresa: 'Industrias del Café S.A.S.',
  sedeArea: 'Planta Principal',
  listaChequeoId: 'decreto-1072',
  listaChequeoTitulo: 'Decreto 1072',
  inspectorNombre: 'Inspector SST',
  fechaInspeccion: '2026-01-10',
  items: [
    {
      id: 'item-1',
      codigo: 'SST-01',
      categoria: 'EPP',
      pregunta: '¿Usa el equipo de protección?',
      guiaVerificacion: 'Verificar el uso.',
      respuesta: 'cumple',
      observacion: '',
    },
  ],
  evidencias: [],
  firma: {
    nombre: 'Ana Pérez',
    cargo: 'Jefa de SST',
    firmaBase64: 'data:image/png;base64,ZmlybWE=',
    fechaFirma: '2026-01-10T08:30:00.000Z',
  },
  estado: 'pendiente_sincronizar',
  porcentajeCumplimiento: 100,
  hallazgosCriticos: 0,
  creadaEn: '2026-01-10T08:00:00.000Z',
  actualizadaEn: REVISION,
  ...overrides,
});

const crearLote = (overrides: Partial<SyncBatchRecord> = {}): SyncBatchRecord => ({
  batchId: BATCH_ID,
  exportedAt: '2026-01-10T10:00:00.000Z',
  deviceId: 'device-1',
  revisiones: { 'insp-1': REVISION },
  total: 1,
  excluidas: 0,
  ...overrides,
});

const crearAcuse = (overrides: Partial<SyncReceipt> = {}): SyncReceipt => ({
  type: 'sst-sync-receipt',
  schemaVersion: 1,
  batchId: BATCH_ID,
  processedAt: PROCESSED_AT,
  results: [{ inspectionId: 'insp-1', status: 'accepted', remoteId: 'SST-REMOTE-001' }],
  ...overrides,
});

const esperarErrorSync = (accion: () => void, codigo: SyncErrorCode): void => {
  try {
    accion();
  } catch (error) {
    expect(error).toBeInstanceOf(SyncError);
    expect((error as SyncError).codigo).toBe(codigo);
    return;
  }

  throw new Error(`Se esperaba un SyncError con código ${codigo}.`);
};

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('parseSyncReceipt', () => {
  test('parses a valid receipt', () => {
    const receipt = parseSyncReceipt(JSON.stringify(crearAcuse()));

    expect(receipt.type).toBe('sst-sync-receipt');
    expect(receipt.batchId).toBe(BATCH_ID);
    expect(receipt.results).toEqual([{ inspectionId: 'insp-1', status: 'accepted', remoteId: 'SST-REMOTE-001' }]);
  });

  test('rejects malformed JSON', () => {
    esperarErrorSync(() => parseSyncReceipt('{'), 'json_invalido');
  });

  test('rejects a different document type', () => {
    const receipt = { ...crearAcuse(), type: 'sst-otra-cosa' };
    esperarErrorSync(() => parseSyncReceipt(JSON.stringify(receipt)), 'tipo_invalido');
  });

  test('rejects an unsupported schema version', () => {
    const receipt = { ...crearAcuse(), schemaVersion: 2 };
    esperarErrorSync(() => parseSyncReceipt(JSON.stringify(receipt)), 'version_invalida');
  });

  test('rejects a receipt above 10 MB', () => {
    esperarErrorSync(() => parseSyncReceipt('x'.repeat(MAX_RECEIPT_BYTES + 1)), 'archivo_grande');
  });
});

describe('aplicarAcuse', () => {
  test('rejects a batch that was not exported from this device', () => {
    esperarErrorSync(() => aplicarAcuse(crearAcuse(), [crearInspeccion()], []), 'lote_desconocido');
  });

  test('does not synchronize an inspection that changed after the export', () => {
    const inspeccion = crearInspeccion({ actualizadaEn: '2026-01-10T12:00:00.000Z' });

    const { inspecciones, resultado } = aplicarAcuse(crearAcuse(), [inspeccion], [crearLote()]);

    expect(resultado).toEqual({ aceptadas: 0, rechazadas: 0, yaSincronizadas: 0, errores: [expect.any(String)] });
    expect(resultado.errores[0]).toContain('cambió después de exportarse');
    expect(inspecciones[0]).toBe(inspeccion);
  });

  test('marks an accepted pending inspection as synchronized', () => {
    const { inspecciones, resultado } = aplicarAcuse(crearAcuse(), [crearInspeccion()], [crearLote()]);

    expect(resultado).toEqual({ aceptadas: 1, rechazadas: 0, yaSincronizadas: 0, errores: [] });
    expect(inspecciones[0]).toMatchObject({
      estado: 'sincronizada',
      remoteId: 'SST-REMOTE-001',
      sincronizadaEn: PROCESSED_AT,
      actualizadaEn: REVISION,
    });
  });

  test('reports a rejected result without touching the inspection', () => {
    const inspeccion = crearInspeccion();
    const receipt = crearAcuse({
      results: [{ inspectionId: 'insp-1', status: 'rejected', error: 'Firma ilegible' }],
    });

    const { inspecciones, resultado } = aplicarAcuse(receipt, [inspeccion], [crearLote()]);

    expect(resultado.aceptadas).toBe(0);
    expect(resultado.rechazadas).toBe(1);
    expect(resultado.errores[0]).toContain('Firma ilegible');
    expect(inspecciones[0]).toBe(inspeccion);
  });

  test('is idempotent when the same receipt is imported twice', () => {
    const primero = aplicarAcuse(crearAcuse(), [crearInspeccion()], [crearLote()]);
    const segundo = aplicarAcuse(crearAcuse(), primero.inspecciones, [crearLote()]);

    expect(segundo.resultado).toEqual({ aceptadas: 0, rechazadas: 0, yaSincronizadas: 1, errores: [] });
    expect(segundo.inspecciones[0]).toBe(primero.inspecciones[0]);
  });
});

describe('procesarAcuse', () => {
  test('does not leave partial writes when persisting the batch fails', async () => {
    const inspeccion = crearInspeccion();
    const batch = buildSyncBatch([inspeccion], 'device-1');

    await StorageService.guardarInspecciones([inspeccion]);
    await registrarLoteSync(batch, 0);

    const setItemOriginal = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
      this: Storage,
      clave: string,
      valor: string,
    ): void {
      if (clave === 'sst_sync_batches') throw new Error('QuotaExceededError');
      setItemOriginal.call(this, clave, valor);
    });

    await expect(procesarAcuse(crearAcuse({ batchId: batch.batchId }))).rejects.toBeInstanceOf(StorageQuotaError);

    const guardadas = await StorageService.listarInspecciones();
    expect(guardadas).toHaveLength(1);
    expect(guardadas[0].estado).toBe('pendiente_sincronizar');
    expect(guardadas[0].remoteId).toBeUndefined();
    expect(guardadas[0].sincronizadaEn).toBeUndefined();

    const lotes = await obtenerLotesSync();
    expect(lotes).toHaveLength(1);
    expect(lotes[0].acuse).toBeUndefined();
  });
});
