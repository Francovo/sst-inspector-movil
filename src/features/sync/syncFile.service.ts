import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

import { StorageQuotaError, StorageService } from '../../services/storage.service';

import { buildSyncBatch, contarPendientes } from './sync.batch';
import { parseSyncReceipt, SyncError } from './sync.receipt';
import { obtenerDeviceId, procesarAcuse, registrarLoteSync } from './sync.storage';
import { MAX_RECEIPT_BYTES } from './sync.types';
import type { SyncBatch, SyncImportResult } from './sync.types';

export interface SyncExportResult {
  batch: SyncBatch;
  excluidas: number;
  compartido: boolean;
}

const marcaDeTiempo = (exportedAt: string): string => exportedAt.replace(/[:.]/g, '-');

const descargarEnWeb = (contenido: string, nombre: string): boolean => {
  const blob = new Blob([contenido], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');

  enlace.href = url;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);

  return true;
};

const compartirEnDispositivo = async (contenido: string, nombre: string): Promise<boolean> => {
  await Filesystem.writeFile({
    path: nombre,
    data: contenido,
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
  });

  const { uri } = await Filesystem.getUri({ path: nombre, directory: Directory.Cache });

  const resultado = await Share.share({
    title: 'Lote de sincronización SST',
    text: 'Lote de inspecciones pendientes de sincronización.',
    url: uri,
    dialogTitle: 'Compartir lote de sincronización',
  });

  // Capacitor reports an empty activityType when the share sheet is dismissed.
  return Boolean(resultado.activityType);
};

export const exportarPendientes = async (): Promise<SyncExportResult> => {
  const inspecciones = await StorageService.listarInspecciones();
  const deviceId = await obtenerDeviceId();
  const batch = buildSyncBatch(inspecciones, deviceId);
  const excluidas = contarPendientes(inspecciones) - batch.inspections.length;

  if (batch.inspections.length === 0) {
    throw new SyncError('sin_pendientes', 'No hay inspecciones pendientes que cumplan los requisitos de cierre.');
  }

  const contenido = JSON.stringify(batch, null, 2);
  const nombre = `sst-sync-batch-${marcaDeTiempo(batch.exportedAt)}.json`;

  try {
    await registrarLoteSync(batch, excluidas);

    const compartido = Capacitor.isNativePlatform()
      ? await compartirEnDispositivo(contenido, nombre)
      : descargarEnWeb(contenido, nombre);

    return { batch, excluidas, compartido };
  } catch (error) {
    if (error instanceof SyncError) throw error;

    if (error instanceof StorageQuotaError) {
      throw new SyncError('almacenamiento', error.message);
    }

    throw new SyncError('exportacion_fallida', 'No se pudo generar o compartir el archivo del lote. Intenta de nuevo.');
  }
};

export const importarAcuse = async (archivo: File): Promise<SyncImportResult> => {
  if (archivo.size > MAX_RECEIPT_BYTES) {
    throw new SyncError('archivo_grande', 'El acuse supera el límite de 10 MB.');
  }

  let contenido: string;

  try {
    contenido = await archivo.text();
  } catch {
    throw new SyncError('lectura_fallida', 'No se pudo leer el archivo seleccionado.');
  }

  const receipt = parseSyncReceipt(contenido);

  try {
    return await procesarAcuse(receipt);
  } catch (error) {
    if (error instanceof SyncError) throw error;

    if (error instanceof StorageQuotaError) {
      throw new SyncError('almacenamiento', error.message);
    }

    throw new SyncError('almacenamiento', 'No se pudo guardar el resultado del acuse.');
  }
};
