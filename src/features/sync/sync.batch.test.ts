import { describe, expect, test } from 'vitest';

import type { InspeccionSST } from '../../models/sst.models';

import { buildSyncBatch, contarPendientes } from './sync.batch';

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
  actualizadaEn: '2026-01-10T09:00:00.000Z',
  ...overrides,
});

describe('buildSyncBatch', () => {
  test('includes only pending inspections that pass closure validation', () => {
    const valida = crearInspeccion({ id: 'valida' });
    const sinFirma = crearInspeccion({ id: 'sin-firma', firma: undefined });
    const borrador = crearInspeccion({ id: 'borrador', estado: 'borrador' });
    const sincronizada = crearInspeccion({ id: 'sincronizada', estado: 'sincronizada' });

    const batch = buildSyncBatch([valida, sinFirma, borrador, sincronizada], 'device-1');

    expect(batch.inspections.map((inspeccion) => inspeccion.id)).toEqual(['valida']);
    expect(contarPendientes([valida, sinFirma, borrador, sincronizada])).toBe(2);
  });

  test('builds the v1 contract fields', () => {
    const batch = buildSyncBatch([crearInspeccion()], 'device-1');

    expect(batch.type).toBe('sst-sync-batch');
    expect(batch.schemaVersion).toBe(1);
    expect(batch.deviceId).toBe('device-1');
    expect(batch.batchId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    expect(Number.isNaN(Date.parse(batch.exportedAt))).toBe(false);

    expect(batch.inspections[0]).toMatchObject({
      id: 'insp-1',
      codigoReporte: 'SST-2026-001',
      actualizadaEn: '2026-01-10T09:00:00.000Z',
      estado: 'pendiente_sincronizar',
    });
  });

  test('creates a new batchId for every batch', () => {
    const primero = buildSyncBatch([crearInspeccion()], 'device-1');
    const segundo = buildSyncBatch([crearInspeccion()], 'device-1');

    expect(primero.batchId).not.toBe(segundo.batchId);
  });
});
