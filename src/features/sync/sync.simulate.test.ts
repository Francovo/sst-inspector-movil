import { beforeEach, describe, expect, test } from 'vitest';

import type { InspeccionSST } from '../../models/sst.models';
import { StorageService } from '../../services/storage.service';

import { simularSincronizacion } from './sync.simulate';
import { obtenerLotesSync } from './sync.storage';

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

beforeEach(() => {
  localStorage.clear();
});

describe('simularSincronizacion', () => {
  test('marks valid pending inspections as synchronized and records the receipt', async () => {
    const valida = crearInspeccion();
    const sinFirma = crearInspeccion({ id: 'insp-2', codigoReporte: 'SST-2026-002', firma: undefined });

    await StorageService.guardarInspecciones([valida, sinFirma]);

    const resultado = await simularSincronizacion();

    expect(resultado).toMatchObject({ aceptadas: 1, rechazadas: 0, yaSincronizadas: 0, excluidas: 1 });

    const guardadas = await StorageService.listarInspecciones();
    expect(guardadas.find((inspeccion) => inspeccion.id === valida.id)).toMatchObject({
      estado: 'sincronizada',
      remoteId: 'SST-REMOTE-001',
    });
    expect(guardadas.find((inspeccion) => inspeccion.id === sinFirma.id)?.estado).toBe('pendiente_sincronizar');

    const lotes = await obtenerLotesSync();
    expect(lotes[0].acuse).toMatchObject({ aceptadas: 1, rechazadas: 0 });
  });

  test('fails when there is nothing valid to synchronize', async () => {
    await StorageService.guardarInspecciones([crearInspeccion({ estado: 'borrador' })]);

    await expect(simularSincronizacion()).rejects.toMatchObject({ codigo: 'sin_pendientes' });
  });
});
