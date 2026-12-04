import type { InspeccionSST } from '../../models/sst.models';

import { MAX_RECEIPT_BYTES, SYNC_RECEIPT_TYPE, SYNC_SCHEMA_VERSION } from './sync.types';
import type { SyncBatchRecord, SyncImportResult, SyncReceipt, SyncReceiptResult } from './sync.types';

export type SyncErrorCode =
  | 'archivo_grande'
  | 'json_invalido'
  | 'tipo_invalido'
  | 'version_invalida'
  | 'estructura_invalida'
  | 'lote_desconocido'
  | 'lectura_fallida'
  | 'sin_pendientes'
  | 'almacenamiento'
  | 'exportacion_fallida';

export class SyncError extends Error {
  constructor(
    readonly codigo: SyncErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'SyncError';
  }
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

const esObjeto = (valor: unknown): valor is Record<string, unknown> =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor);

const esTexto = (valor: unknown): valor is string => typeof valor === 'string' && valor.trim().length > 0;

const esFechaISO = (valor: unknown): valor is string =>
  esTexto(valor) && ISO_DATE.test(valor) && !Number.isNaN(Date.parse(valor));

const errorDeEstructura = (mensaje: string): SyncError => new SyncError('estructura_invalida', mensaje);

const validarResultado = (valor: unknown, indice: number, ids: Set<string>): SyncReceiptResult => {
  if (!esObjeto(valor)) {
    throw errorDeEstructura(`results[${indice}] debe ser un objeto.`);
  }

  const { inspectionId } = valor;

  if (!esTexto(inspectionId)) {
    throw errorDeEstructura(`results[${indice}].inspectionId es obligatorio.`);
  }

  const id = inspectionId.trim();

  if (ids.has(id)) {
    throw errorDeEstructura(`results contiene inspectionId duplicado: ${id}.`);
  }

  ids.add(id);

  if (valor.status === 'accepted') {
    if (!esTexto(valor.remoteId)) {
      throw errorDeEstructura(`El resultado aceptado de ${id} requiere remoteId.`);
    }

    return { inspectionId: id, status: 'accepted', remoteId: valor.remoteId.trim() };
  }

  if (valor.status === 'rejected') {
    if (!esTexto(valor.error)) {
      throw errorDeEstructura(`El resultado rechazado de ${id} requiere error.`);
    }

    return { inspectionId: id, status: 'rejected', error: valor.error.trim() };
  }

  throw errorDeEstructura(`results[${indice}].status debe ser "accepted" o "rejected".`);
};

export const parseSyncReceipt = (raw: string): SyncReceipt => {
  if (new TextEncoder().encode(raw).byteLength > MAX_RECEIPT_BYTES) {
    throw new SyncError('archivo_grande', 'El acuse supera el límite de 10 MB.');
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new SyncError('json_invalido', 'El archivo no contiene JSON válido.');
  }

  if (!esObjeto(parsed)) {
    throw new SyncError('json_invalido', 'El acuse debe ser un objeto JSON.');
  }

  if (parsed.type !== SYNC_RECEIPT_TYPE) {
    throw new SyncError('tipo_invalido', 'El archivo no es un acuse de sincronización (type "sst-sync-receipt").');
  }

  if (parsed.schemaVersion !== SYNC_SCHEMA_VERSION) {
    throw new SyncError('version_invalida', `Versión de esquema no soportada: se esperaba ${SYNC_SCHEMA_VERSION}.`);
  }

  if (!esTexto(parsed.batchId)) {
    throw errorDeEstructura('Falta batchId en el acuse.');
  }

  if (!esFechaISO(parsed.processedAt)) {
    throw errorDeEstructura('processedAt no es una fecha ISO-8601 válida.');
  }

  if (!Array.isArray(parsed.results)) {
    throw errorDeEstructura('results debe ser un arreglo.');
  }

  const ids = new Set<string>();

  return {
    type: SYNC_RECEIPT_TYPE,
    schemaVersion: SYNC_SCHEMA_VERSION,
    batchId: parsed.batchId.trim(),
    processedAt: parsed.processedAt,
    results: parsed.results.map((item, indice) => validarResultado(item, indice, ids)),
  };
};

export interface SyncApplyResult {
  inspecciones: InspeccionSST[];
  resultado: SyncImportResult;
}

export const aplicarAcuse = (
  receipt: SyncReceipt,
  inspecciones: readonly InspeccionSST[],
  batches: readonly SyncBatchRecord[],
): SyncApplyResult => {
  const lote = batches.find((batch) => batch.batchId === receipt.batchId);

  if (!lote) {
    throw new SyncError('lote_desconocido', `El lote ${receipt.batchId} no fue exportado desde este dispositivo.`);
  }

  const resultado: SyncImportResult = {
    aceptadas: 0,
    rechazadas: 0,
    yaSincronizadas: 0,
    errores: [],
  };
  const porId = new Map(inspecciones.map((inspeccion) => [inspeccion.id, inspeccion]));
  const actualizadas = new Map<string, InspeccionSST>();

  for (const item of receipt.results) {
    const inspeccion = porId.get(item.inspectionId);

    if (!inspeccion) {
      resultado.errores.push(`No existe la inspección ${item.inspectionId} en este dispositivo.`);
      continue;
    }

    if (item.status === 'rejected') {
      resultado.rechazadas += 1;
      resultado.errores.push(`${inspeccion.codigoReporte}: ${item.error}`);
      continue;
    }

    if (inspeccion.estado === 'sincronizada') {
      resultado.yaSincronizadas += 1;
      continue;
    }

    if (inspeccion.estado !== 'pendiente_sincronizar') {
      resultado.errores.push(
        `${inspeccion.codigoReporte} está en estado "${inspeccion.estado}"; no se marcó como sincronizada.`,
      );
      continue;
    }

    if (lote.revisiones[inspeccion.id] !== inspeccion.actualizadaEn) {
      resultado.errores.push(
        `${inspeccion.codigoReporte} cambió después de exportarse; expórtala de nuevo antes de importar el acuse.`,
      );
      continue;
    }

    actualizadas.set(inspeccion.id, {
      ...inspeccion,
      estado: 'sincronizada',
      remoteId: item.remoteId,
      sincronizadaEn: receipt.processedAt,
    });
    resultado.aceptadas += 1;
  }

  return {
    inspecciones: inspecciones.map((inspeccion) => actualizadas.get(inspeccion.id) ?? inspeccion),
    resultado,
  };
};
