import { StorageQuotaError, StorageService } from '../../services/storage.service';

import { crearId } from './sync.batch';
import { aplicarAcuse, SyncError } from './sync.receipt';
import type { SyncBatch, SyncBatchRecord, SyncImportResult, SyncReceipt } from './sync.types';

export const SYNC_BATCHES_KEY = 'sst_sync_batches';
export const DEVICE_ID_KEY = 'sst_device_id';

const MAX_LOTES = 20;

const escribir = (clave: string, valor: string): void => {
  try {
    localStorage.setItem(clave, valor);
  } catch {
    throw new StorageQuotaError();
  }
};

const escribirLotes = (lotes: SyncBatchRecord[]): void =>
  escribir(SYNC_BATCHES_KEY, JSON.stringify(lotes.slice(0, MAX_LOTES)));

export const obtenerLotesSync = async (): Promise<SyncBatchRecord[]> => {
  const raw = localStorage.getItem(SYNC_BATCHES_KEY);
  if (!raw) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SyncBatchRecord[]) : [];
  } catch {
    return [];
  }
};

export const registrarLoteSync = async (batch: SyncBatch, excluidas: number): Promise<SyncBatchRecord> => {
  const registro: SyncBatchRecord = {
    batchId: batch.batchId,
    exportedAt: batch.exportedAt,
    deviceId: batch.deviceId,
    revisiones: Object.fromEntries(batch.inspections.map((inspeccion) => [inspeccion.id, inspeccion.actualizadaEn])),
    total: batch.inspections.length,
    excluidas,
  };

  const lotes = await obtenerLotesSync();
  escribirLotes([registro, ...lotes.filter((lote) => lote.batchId !== registro.batchId)]);

  return registro;
};

export const obtenerDeviceId = async (): Promise<string> => {
  const existente = localStorage.getItem(DEVICE_ID_KEY);
  if (existente) return existente;

  const id = crearId();
  escribir(DEVICE_ID_KEY, id);

  return id;
};

export const procesarAcuse = async (receipt: SyncReceipt): Promise<SyncImportResult> => {
  const [inspecciones, lotes] = await Promise.all([StorageService.listarInspecciones(), obtenerLotesSync()]);
  const { inspecciones: actualizadas, resultado } = aplicarAcuse(receipt, inspecciones, lotes);
  const lote = lotes.find((item) => item.batchId === receipt.batchId);

  if (!lote) {
    throw new SyncError('lote_desconocido', `El lote ${receipt.batchId} no está registrado.`);
  }

  const hayCambios = actualizadas.some((inspeccion, indice) => inspeccion !== inspecciones[indice]);
  const registro: SyncBatchRecord = {
    ...lote,
    acuse: {
      processedAt: receipt.processedAt,
      aceptadas: resultado.aceptadas,
      rechazadas: resultado.rechazadas,
      yaSincronizadas: resultado.yaSincronizadas,
    },
  };

  try {
    if (hayCambios) await StorageService.guardarInspecciones(actualizadas);
    escribirLotes([registro, ...lotes.filter((item) => item.batchId !== registro.batchId)]);
  } catch (error) {
    // localStorage has no transactions: restore the snapshot if the second write fails.
    if (hayCambios) {
      try {
        await StorageService.guardarInspecciones(inspecciones);
      } catch {
        // Best-effort rollback; the original failure is the useful one.
      }
    }

    throw error;
  }

  return resultado;
};
