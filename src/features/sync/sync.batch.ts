import type { InspeccionSST } from '../../models/sst.models';
import { validarCierre } from '../inspection/validation';

import { SYNC_BATCH_TYPE, SYNC_SCHEMA_VERSION } from './sync.types';
import type { SyncBatch } from './sync.types';

export const crearId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  // Fallback for WebViews without crypto.randomUUID; ids only need to be unique.
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0;
    return (char === 'x' ? random : (random & 0x3) | 0x8).toString(16);
  });
};

export const contarPendientes = (inspecciones: readonly InspeccionSST[]): number =>
  inspecciones.filter((inspeccion) => inspeccion.estado === 'pendiente_sincronizar').length;

export const filtrarPendientesValidas = (inspecciones: readonly InspeccionSST[]): InspeccionSST[] =>
  inspecciones.filter(
    (inspeccion) => inspeccion.estado === 'pendiente_sincronizar' && validarCierre(inspeccion).valida,
  );

export const buildSyncBatch = (inspecciones: readonly InspeccionSST[], deviceId: string): SyncBatch => ({
  type: SYNC_BATCH_TYPE,
  schemaVersion: SYNC_SCHEMA_VERSION,
  batchId: crearId(),
  exportedAt: new Date().toISOString(),
  deviceId,
  inspections: filtrarPendientesValidas(inspecciones),
});
