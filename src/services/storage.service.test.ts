import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { InspeccionSST } from '../models/sst.models';

import { StorageQuotaError, StorageService } from './storage.service';

const STORAGE_KEY = 'sst_inspecciones_locales';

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
  estado: 'borrador',
  porcentajeCumplimiento: 0,
  hallazgosCriticos: 0,
  creadaEn: '2026-01-10T08:00:00.000Z',
  actualizadaEn: '2026-01-10T08:00:00.000Z',
  ...overrides,
});

const seed = (inspecciones: unknown[]): void => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(inspecciones));
};

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('StorageService', () => {
  test('returns an empty list when nothing is stored', async () => {
    await expect(StorageService.listarInspecciones()).resolves.toEqual([]);
  });

  test('normalizes legacy records without dates', async () => {
    seed([{ ...crearInspeccion(), creadaEn: undefined, actualizadaEn: undefined }]);

    const [guardada] = await StorageService.listarInspecciones();

    expect(guardada.creadaEn).toBe('2026-01-10');
    expect(guardada.actualizadaEn).toBe('2026-01-10');
  });

  test('lists inspections by actualizadaEn descending', async () => {
    seed([
      crearInspeccion({ id: 'antigua', actualizadaEn: '2026-01-11T08:00:00.000Z' }),
      crearInspeccion({ id: 'reciente', actualizadaEn: '2026-01-12T08:00:00.000Z' }),
    ]);

    const inspecciones = await StorageService.obtenerInspecciones();

    expect(inspecciones.map((item) => item.id)).toEqual(['reciente', 'antigua']);
  });

  test('preserves creadaEn and refreshes actualizadaEn on save', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-02-02T10:00:00.000Z'));
    seed([crearInspeccion()]);

    await StorageService.guardarInspeccion(crearInspeccion({ empresa: 'Empresa actualizada' }));

    const inspecciones = await StorageService.listarInspecciones();
    expect(inspecciones).toHaveLength(1);
    expect(inspecciones[0].empresa).toBe('Empresa actualizada');
    expect(inspecciones[0].creadaEn).toBe('2026-01-10T08:00:00.000Z');
    expect(inspecciones[0].actualizadaEn).toBe('2026-02-02T10:00:00.000Z');
  });

  test('sets actualizadaEn when saving a new inspection', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-02-02T10:00:00.000Z'));

    await StorageService.guardarInspeccion(crearInspeccion());

    const inspecciones = await StorageService.listarInspecciones();
    expect(inspecciones).toHaveLength(1);
    expect(inspecciones[0].creadaEn).toBe('2026-01-10T08:00:00.000Z');
    expect(inspecciones[0].actualizadaEn).toBe('2026-02-02T10:00:00.000Z');
  });

  test('removes only the requested inspection', async () => {
    seed([crearInspeccion({ id: 'uno' }), crearInspeccion({ id: 'dos' })]);

    await StorageService.eliminarInspeccion('uno');

    const inspecciones = await StorageService.listarInspecciones();
    expect(inspecciones.map((item) => item.id)).toEqual(['dos']);
  });

  test('throws StorageQuotaError when the device storage is full', async () => {
    seed([crearInspeccion()]);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });

    await expect(StorageService.guardarInspeccion(crearInspeccion())).rejects.toBeInstanceOf(StorageQuotaError);
  });
});
