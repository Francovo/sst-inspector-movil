import type { InspeccionSST } from '../../models/sst.models';

export const SYNC_BATCH_TYPE = 'sst-sync-batch' as const;
export const SYNC_RECEIPT_TYPE = 'sst-sync-receipt' as const;
export const SYNC_SCHEMA_VERSION = 1 as const;
export const MAX_RECEIPT_BYTES = 10 * 1024 * 1024;

export interface SyncBatch {
  type: typeof SYNC_BATCH_TYPE;
  schemaVersion: typeof SYNC_SCHEMA_VERSION;
  batchId: string;
  exportedAt: string;
  deviceId: string;
  inspections: InspeccionSST[];
}

export type SyncReceiptStatus = 'accepted' | 'rejected';

export interface SyncAcceptedResult {
  inspectionId: string;
  status: 'accepted';
  remoteId: string;
}

export interface SyncRejectedResult {
  inspectionId: string;
  status: 'rejected';
  error: string;
}

export type SyncReceiptResult = SyncAcceptedResult | SyncRejectedResult;

export interface SyncReceipt {
  type: typeof SYNC_RECEIPT_TYPE;
  schemaVersion: typeof SYNC_SCHEMA_VERSION;
  batchId: string;
  processedAt: string;
  results: SyncReceiptResult[];
}

export interface SyncReceiptSummary {
  processedAt: string;
  aceptadas: number;
  rechazadas: number;
  yaSincronizadas: number;
}

export interface SyncBatchRecord {
  batchId: string;
  exportedAt: string;
  deviceId: string;
  /** actualizadaEn de cada inspección cuando se exportó el lote. */
  revisiones: Record<string, string>;
  total: number;
  excluidas: number;
  acuse?: SyncReceiptSummary;
}

export interface SyncImportResult {
  aceptadas: number;
  rechazadas: number;
  yaSincronizadas: number;
  errores: string[];
}
