import { IonIcon, IonSpinner, IonToast, useIonRouter, useIonViewWillEnter } from '@ionic/react';
import {
  alertCircleOutline,
  checkmarkCircleOutline,
  checkmarkDoneOutline,
  cloudDownloadOutline,
  cloudOfflineOutline,
  cloudUploadOutline,
  documentTextOutline,
  informationCircleOutline,
  timeOutline,
} from 'ionicons/icons';
import type { ChangeEvent, JSX } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';

import PageHeading from '../components/PageHeading';
import PageShell from '../components/PageShell';
import { formatearFecha } from '../features/inspection/date';
import { useNetworkStatus } from '../features/network/networkContext';
import { contarPendientes, filtrarPendientesValidas } from '../features/sync/sync.batch';
import { SyncError } from '../features/sync/sync.receipt';
import { simularSincronizacion } from '../features/sync/sync.simulate';
import type { SyncSimulationResult } from '../features/sync/sync.simulate';
import { obtenerLotesSync } from '../features/sync/sync.storage';
import type { SyncBatchRecord, SyncImportResult } from '../features/sync/sync.types';
import { exportarPendientes, importarAcuse } from '../features/sync/syncFile.service';
import type { EstadoInspeccion, InspeccionSST } from '../models/sst.models';
import { StorageService } from '../services/storage.service';

import './Sincronizacion.css';

const ESTADO_TEXTO: Record<EstadoInspeccion, string> = {
  borrador: 'Borrador',
  pendiente_sincronizar: 'Pendiente',
  sincronizada: 'Sincronizada',
};

const ESTADO_CLASE: Record<EstadoInspeccion, string> = {
  borrador: 'sync__badge--draft',
  pendiente_sincronizar: 'sst-badge--warning',
  sincronizada: 'sst-badge--success',
};

const describirError = (error: unknown): string =>
  error instanceof SyncError ? error.message : 'Ocurrió un error inesperado. Intenta de nuevo.';

const resumirAcuse = (resultado: SyncImportResult): string => {
  const partes = [`${resultado.aceptadas} aceptadas`, `${resultado.rechazadas} rechazadas`];

  if (resultado.yaSincronizadas > 0) {
    partes.push(`${resultado.yaSincronizadas} ya sincronizadas`);
  }

  if (resultado.errores.length > 0) {
    partes.push(`${resultado.errores.length} con error`);
  }

  return `Acuse aplicado: ${partes.join(', ')}.`;
};

const resumirSimulacion = (resultado: SyncSimulationResult): string => {
  const partes = [
    resultado.aceptadas === 1 ? '1 inspección sincronizada' : `${resultado.aceptadas} inspecciones sincronizadas`,
  ];

  if (resultado.excluidas > 0) {
    partes.push(`${resultado.excluidas} fuera por validación`);
  }

  return `Sincronización simulada: ${partes.join(', ')}.`;
};

const Sincronizacion = (): JSX.Element => {
  const router = useIonRouter();
  const { online } = useNetworkStatus();
  const [inspecciones, setInspecciones] = useState<InspeccionSST[]>([]);
  const [lotes, setLotes] = useState<SyncBatchRecord[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState(false);
  const [exportando, setExportando] = useState(false);
  const [importando, setImportando] = useState(false);
  const [simulando, setSimulando] = useState(false);
  const [resultado, setResultado] = useState<SyncImportResult | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [recarga, setRecarga] = useState(0);
  const inputAcuse = useRef<HTMLInputElement>(null);
  const ultimaCarga = useRef(0);

  const cargar = useCallback(async (): Promise<void> => {
    const solicitud = ++ultimaCarga.current;

    try {
      const [items, registros] = await Promise.all([StorageService.listarInspecciones(), obtenerLotesSync()]);

      if (solicitud !== ultimaCarga.current) return;

      setInspecciones(items);
      setLotes(registros);
      setErrorCarga(false);
    } catch {
      if (solicitud === ultimaCarga.current) setErrorCarga(true);
    } finally {
      if (solicitud === ultimaCarga.current) setCargando(false);
    }
  }, []);

  useEffect(() => {
    // El estado vive en localStorage, fuera de React: recargar tras exportar/importar.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void cargar();
  }, [cargar, recarga]);

  // Ionic mantiene la página montada al volver: refrescar en cada entrada.
  useIonViewWillEnter(() => {
    void cargar();
  });

  const pendientes = contarPendientes(inspecciones);
  const validas = filtrarPendientesValidas(inspecciones).length;
  const invalidas = pendientes - validas;
  const borradores = inspecciones.filter((inspeccion) => inspeccion.estado === 'borrador').length;
  const sincronizadas = inspecciones.filter((inspeccion) => inspeccion.estado === 'sincronizada').length;
  const ultimoLote = lotes[0];

  const reintentar = () => {
    setCargando(true);
    setErrorCarga(false);
    setRecarga((valor) => valor + 1);
  };

  const manejarExportacion = async (): Promise<void> => {
    setExportando(true);

    try {
      const { batch, excluidas, compartido } = await exportarPendientes();
      const total = batch.inspections.length;
      const resumen =
        excluidas > 0
          ? `Lote de ${total} inspecciones generado. ${excluidas} pendientes quedaron fuera por validación.`
          : `Lote de ${total} inspecciones generado correctamente.`;

      setToast(compartido ? resumen : `El archivo no se compartió. ${resumen}`);
      setRecarga((valor) => valor + 1);
    } catch (error) {
      setToast(describirError(error));
    } finally {
      setExportando(false);
    }
  };

  const manejarSimulacion = async (): Promise<void> => {
    setSimulando(true);

    try {
      const aplicado = await simularSincronizacion();
      setResultado(aplicado);
      setToast(resumirSimulacion(aplicado));
      setRecarga((valor) => valor + 1);
    } catch (error) {
      setToast(describirError(error));
    } finally {
      setSimulando(false);
    }
  };

  const manejarArchivo = async (evento: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const archivo = evento.target.files?.[0];
    evento.target.value = '';

    if (!archivo) return;

    setImportando(true);

    try {
      const aplicado = await importarAcuse(archivo);
      setResultado(aplicado);
      setToast(resumirAcuse(aplicado));
      setRecarga((valor) => valor + 1);
    } catch (error) {
      setToast(describirError(error));
    } finally {
      setImportando(false);
    }
  };

  return (
    <PageShell
      header={{ withMenu: true }}
      overlay={
        <IonToast
          duration={3500}
          isOpen={toast !== null}
          message={toast ?? ''}
          onDidDismiss={() => setToast(null)}
          position="top"
        />
      }
    >
      <div className="sync">
        <PageHeading
          icon={cloudUploadOutline}
          subtitle="Sincronización manual por archivos y simulación local para demostraciones."
          title="Sincronización"
        />

        <div className={`sst-note ${online ? 'sst-note--info' : 'sync__note--offline'}`}>
          <IonIcon aria-hidden="true" icon={online ? informationCircleOutline : cloudOfflineOutline} />
          <div>
            <h3>{online ? 'Con conexión a Internet' : 'Sin conexión'}</h3>
            <p>
              {online
                ? 'La sincronización con un servidor central no está disponible: exporta e importa los archivos JSON manualmente.'
                : 'Puedes exportar e importar los archivos JSON igualmente; todo el intercambio ocurre en este dispositivo.'}
            </p>
          </div>
        </div>

        <section aria-label="Estado de las inspecciones" className="sync__stats">
          <div className="sst-card sync__stat sync__stat--draft">
            <strong>{borradores}</strong>
            <span>Borradores</span>
          </div>
          <div className="sst-card sync__stat sync__stat--pending">
            <strong>{pendientes}</strong>
            <span>Pendientes</span>
          </div>
          <div className="sst-card sync__stat sync__stat--synced">
            <strong>{sincronizadas}</strong>
            <span>Sincronizadas</span>
          </div>
        </section>

        <div className="sync__actions">
          <section className="sst-card sync__panel">
            <h2>Simular sincronización</h2>
            <p>
              Modo demostración: marca las inspecciones pendientes como sincronizadas sin enviar datos a ningún
              servidor.
            </p>
            <button
              className="sst-button sst-button--primary sst-button--block"
              disabled={cargando || validas === 0 || simulando}
              onClick={() => void manejarSimulacion()}
              type="button"
            >
              {simulando ? (
                <IonSpinner aria-label="Simulando sincronización" name="crescent" />
              ) : (
                <IonIcon aria-hidden="true" icon={checkmarkDoneOutline} />
              )}
              {simulando ? 'Sincronizando…' : 'Simular sincronización'}
            </button>
            <small>Usa las mismas validaciones y el mismo acuse que la sincronización por archivos.</small>
          </section>

          <section className="sst-card sync__panel">
            <h2>Exportar pendientes</h2>
            <p>Genera un JSON con las inspecciones pendientes que ya cumplen los requisitos de cierre.</p>
            <p className="sync__meta">
              {validas} listas para exportar
              {invalidas > 0 ? ` · ${invalidas} pendientes no válidas` : ''}
            </p>
            <button
              className="sst-button sst-button--primary sst-button--block"
              disabled={cargando || validas === 0 || exportando}
              onClick={() => void manejarExportacion()}
              type="button"
            >
              {exportando ? (
                <IonSpinner aria-label="Generando lote" name="crescent" />
              ) : (
                <IonIcon aria-hidden="true" icon={cloudDownloadOutline} />
              )}
              {exportando ? 'Generando lote…' : 'Exportar pendientes'}
            </button>
            <small>En Android se abre el menú para compartir el archivo; en web se descarga.</small>
          </section>

          <section className="sst-card sync__panel">
            <h2>Importar acuse</h2>
            <p>Selecciona el archivo de acuse que devolvió el procesamiento del lote.</p>
            <button
              className="sst-button sst-button--outline sst-button--block"
              disabled={cargando || importando}
              onClick={() => inputAcuse.current?.click()}
              type="button"
            >
              {importando ? (
                <IonSpinner aria-label="Aplicando acuse" name="crescent" />
              ) : (
                <IonIcon aria-hidden="true" icon={cloudUploadOutline} />
              )}
              {importando ? 'Aplicando acuse…' : 'Importar acuse'}
            </button>
            <input
              accept="application/json"
              className="sync__file"
              onChange={(evento) => void manejarArchivo(evento)}
              ref={inputAcuse}
              type="file"
            />
            <small>Solo se aceptan acuses de hasta 10 MB.</small>
          </section>
        </div>

        <section className="sst-card sync__panel">
          <h2>Último lote</h2>
          {ultimoLote ? (
            <>
              <dl className="sync__details">
                <div>
                  <dt>Lote</dt>
                  <dd>{ultimoLote.batchId}</dd>
                </div>
                <div>
                  <dt>Exportado</dt>
                  <dd>{formatearFecha(ultimoLote.exportedAt, { dateStyle: 'medium', timeStyle: 'short' })}</dd>
                </div>
                <div>
                  <dt>Inspecciones</dt>
                  <dd>
                    {ultimoLote.total}
                    {ultimoLote.excluidas > 0 ? ` (+${ultimoLote.excluidas} fuera)` : ''}
                  </dd>
                </div>
              </dl>
              <div className={`sync__receipt${ultimoLote.acuse ? ' sync__receipt--done' : ''}`}>
                <IonIcon aria-hidden="true" icon={ultimoLote.acuse ? checkmarkCircleOutline : alertCircleOutline} />
                {ultimoLote.acuse ? (
                  <p>
                    Acuse del{' '}
                    {formatearFecha(ultimoLote.acuse.processedAt, { dateStyle: 'medium', timeStyle: 'short' })}:{' '}
                    {ultimoLote.acuse.aceptadas} aceptadas, {ultimoLote.acuse.rechazadas} rechazadas,{' '}
                    {ultimoLote.acuse.yaSincronizadas} ya sincronizadas.
                  </p>
                ) : (
                  <p>Sin acuse importado todavía.</p>
                )}
              </div>
            </>
          ) : (
            <p className="sync__empty-line">Aún no has exportado ningún lote en este dispositivo.</p>
          )}
        </section>

        {resultado && (
          <section aria-live="polite" className="sst-card sync__panel">
            <h2>Resultado del último acuse</h2>
            <dl className="sync__result">
              <div>
                <dt>Aceptadas</dt>
                <dd>{resultado.aceptadas}</dd>
              </div>
              <div>
                <dt>Rechazadas</dt>
                <dd>{resultado.rechazadas}</dd>
              </div>
              <div>
                <dt>Ya sincronizadas</dt>
                <dd>{resultado.yaSincronizadas}</dd>
              </div>
              <div>
                <dt>Errores</dt>
                <dd>{resultado.errores.length}</dd>
              </div>
            </dl>
            {resultado.errores.length > 0 && (
              <ul className="sync__errors">
                {resultado.errores.map((error, indice) => (
                  <li key={`${indice}-${error}`}>{error}</li>
                ))}
              </ul>
            )}
          </section>
        )}

        <section className="sync__history">
          <h2>Inspecciones en este dispositivo</h2>
          {cargando ? (
            <div className="sync__center">
              <IonSpinner name="crescent" />
              <p>Cargando las inspecciones…</p>
            </div>
          ) : errorCarga ? (
            <section className="sst-card sync__empty">
              <IonIcon aria-hidden="true" icon={alertCircleOutline} />
              <h3>No se pudieron leer las inspecciones</h3>
              <p>Revisa el almacenamiento del dispositivo e intenta de nuevo.</p>
              <button className="sst-button sst-button--outline" onClick={reintentar} type="button">
                Reintentar
              </button>
            </section>
          ) : inspecciones.length === 0 ? (
            <section className="sst-card sync__empty">
              <IonIcon aria-hidden="true" icon={documentTextOutline} />
              <h3>No hay inspecciones guardadas</h3>
              <p>Completa una inspección y fírmala para poder exportarla.</p>
            </section>
          ) : (
            <ul className="sync__list">
              {inspecciones.map((inspeccion) => (
                <li key={inspeccion.id}>
                  <button
                    className="sst-card sync__item"
                    onClick={() => router.push(`/resumen/${inspeccion.id}`)}
                    type="button"
                  >
                    <span className="sync__item-copy">
                      <strong>{inspeccion.codigoReporte}</strong>
                      <span>
                        {inspeccion.empresa} · {inspeccion.sedeArea}
                      </span>
                      <span className="sync__item-date">
                        <IonIcon aria-hidden="true" icon={timeOutline} />
                        {formatearFecha(inspeccion.actualizadaEn, { dateStyle: 'medium', timeStyle: 'short' })}
                      </span>
                    </span>
                    <span className={`sst-badge ${ESTADO_CLASE[inspeccion.estado]}`}>
                      {ESTADO_TEXTO[inspeccion.estado]}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </PageShell>
  );
};

export default Sincronizacion;
