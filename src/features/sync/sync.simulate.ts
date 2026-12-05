import { StorageQuotaError, StorageService } from '../../services/storage.service';

import { buildSyncBatch, contarPendientes } from './sync.batch';
import { SyncError } from './sync.receipt';
import { obtenerDeviceId, procesarAcuse, registrarLoteSync } from './sync.storage';
import { SYNC_RECEIPT_TYPE, SYNC_SCHEMA_VERSION } from './sync.types';
import type { SyncImportResult, SyncReceiptResult } from './sync.types';

export interface SyncSimulationResult extends SyncImportResult {
  excluidas: number;
}

/**
 * Demo-only path: records a local batch and applies an accepting receipt in
 * memory, reusing the same pipeline as an imported receipt.
 */
export const simularSincronizacion = async (): Promise<SyncSimulationResult> => {
  try {
    const inspecciones = await StorageService.listarInspecciones();
    const deviceId = await obtenerDeviceId();
    const batch = buildSyncBatch(inspecciones, deviceId);
    const excluidas = contarPendientes(inspecciones) - batch.inspections.length;

    if (batch.inspections.length === 0) {
      throw new SyncError('sin_pendientes', 'No hay inspecciones pendientes que cumplan los requisitos de cierre.');
    }

    const results: SyncReceiptResult[] = batch.inspections.map((inspeccion, indice) => ({
      inspectionId: inspeccion.id,
      status: 'accepted',
      remoteId: `SST-REMOTE-${String(indice + 1).padStart(3, '0')}`,
    }));

    await registrarLoteSync(batch, excluidas);

    const resultado = await procesarAcuse({
      type: SYNC_RECEIPT_TYPE,
      schemaVersion: SYNC_SCHEMA_VERSION,
      batchId: batch.batchId,
      processedAt: new Date().toISOString(),
      results,
    });

    return { ...resultado, excluidas };
  } catch (error) {
    if (error instanceof SyncError) throw error;
    if (error instanceof StorageQuotaError) throw new SyncError('almacenamiento', error.message);

    throw new SyncError('exportacion_fallida', 'No se pudo simular la sincronización. Intenta de nuevo.');
  }
};
