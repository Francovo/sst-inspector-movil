import { IonAlert, IonIcon, IonSpinner, IonToast } from '@ionic/react';
import {
  addOutline,
  arrowForwardOutline,
  documentTextOutline,
  listOutline,
  timeOutline,
  trashOutline,
} from 'ionicons/icons';
import type { JSX } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import PageHeading from '../../components/PageHeading';
import PageShell from '../../components/PageShell';
import type { EstadoInspeccion, InspeccionSST } from '../../models/sst.models';
import { StorageService } from '../../services/storage.service';

import './Inspecciones.css';

type Filtro = 'todas' | EstadoInspeccion;

const FILTROS: readonly { value: Filtro; label: string }[] = [
  { value: 'todas', label: 'Todas' },
  { value: 'borrador', label: 'Borradores' },
  { value: 'pendiente_sincronizar', label: 'Pendientes' },
  { value: 'sincronizada', label: 'Sincronizadas' },
];

const ESTADOS: Record<EstadoInspeccion, { label: string; tone: string }> = {
  borrador: { label: 'Borrador', tone: 'inspecciones__badge--draft' },
  pendiente_sincronizar: { label: 'Pendiente', tone: 'sst-badge--warning' },
  sincronizada: { label: 'Sincronizada', tone: 'sst-badge--success' },
};

const formatDate = (value: string): string => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium' }).format(date);
};

/**
 * Local inspection history: filters saved reports and opens each one by id,
 * so deep links and back navigation land on the same inspection.
 */
const Inspecciones = (): JSX.Element => {
  const navigate = useNavigate();
  const [inspecciones, setInspecciones] = useState<InspeccionSST[]>([]);
  const [filtro, setFiltro] = useState<Filtro>('todas');
  const [cargando, setCargando] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [pendingDelete, setPendingDelete] = useState<InspeccionSST | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    StorageService.listarInspecciones()
      .then((items) => {
        if (active) setInspecciones(items);
      })
      .catch(() => {
        if (!active) return;
        setInspecciones([]);
        setLoadError(true);
      })
      .finally(() => {
        if (active) setCargando(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const visibles = useMemo(
    () => (filtro === 'todas' ? inspecciones : inspecciones.filter((item) => item.estado === filtro)),
    [filtro, inspecciones],
  );

  const retry = () => {
    setCargando(true);
    setLoadError(false);
    setReloadKey((current) => current + 1);
  };

  const eliminar = async (inspeccion: InspeccionSST) => {
    try {
      await StorageService.eliminarInspeccion(inspeccion.id);
      setInspecciones((current) => current.filter((item) => item.id !== inspeccion.id));
      setToast('Inspección eliminada.');
    } catch {
      setToast('No se pudo eliminar la inspección. Intenta de nuevo.');
    }
  };

  return (
    <PageShell header={{ withMenu: true }}>
      <div className="inspecciones">
        <PageHeading
          subtitle="Consulta, continúa o elimina las inspecciones guardadas en este dispositivo"
          title="Historial de inspecciones"
        />

        {cargando ? (
          <div className="inspecciones__center">
            <IonSpinner name="crescent" />
            <p>Cargando las inspecciones…</p>
          </div>
        ) : loadError ? (
          <section className="sst-card inspecciones__empty">
            <IonIcon aria-hidden="true" className="inspecciones__empty-icon" icon={listOutline} />
            <h2>No se pudieron leer las inspecciones</h2>
            <p>Revisa el almacenamiento del dispositivo e intenta de nuevo.</p>
            <button className="sst-button sst-button--primary" onClick={retry} type="button">
              Reintentar
            </button>
          </section>
        ) : inspecciones.length === 0 ? (
          <section className="sst-card inspecciones__empty">
            <IonIcon aria-hidden="true" className="inspecciones__empty-icon" icon={listOutline} />
            <h2>No hay inspecciones guardadas</h2>
            <p>Comienza una inspección para verla aquí cuando la guardes.</p>
            <button className="sst-button sst-button--primary" onClick={() => navigate('/listas')} type="button">
              <IonIcon aria-hidden="true" icon={addOutline} />
              Nueva inspección
            </button>
          </section>
        ) : (
          <>
            <div aria-label="Filtrar por estado" className="inspecciones__filters" role="group">
              {FILTROS.map((item) => (
                <button
                  aria-pressed={filtro === item.value}
                  className={`inspecciones__filter${filtro === item.value ? ' inspecciones__filter--active' : ''}`}
                  key={item.value}
                  onClick={() => setFiltro(item.value)}
                  type="button"
                >
                  {item.label}
                </button>
              ))}
            </div>

            {visibles.length === 0 ? (
              <p className="inspecciones__empty-line">No hay inspecciones en este estado.</p>
            ) : (
              <ul className="inspecciones__list">
                {visibles.map((inspeccion) => {
                  const estado = ESTADOS[inspeccion.estado];

                  return (
                    <li key={inspeccion.id}>
                      <article className="sst-card inspecciones__card">
                        <header className="inspecciones__top">
                          <div className="inspecciones__copy">
                            <h3>{inspeccion.codigoReporte}</h3>
                            <p>{inspeccion.empresa}</p>
                          </div>
                          <span className={`sst-badge ${estado.tone}`}>{estado.label}</span>
                        </header>

                        <dl className="inspecciones__meta">
                          <div>
                            <dt>
                              <IonIcon aria-hidden="true" icon={documentTextOutline} />
                              Lista
                            </dt>
                            <dd>{inspeccion.listaChequeoTitulo}</dd>
                          </div>
                          <div>
                            <dt>
                              <IonIcon aria-hidden="true" icon={timeOutline} />
                              Fecha
                            </dt>
                            <dd>{formatDate(inspeccion.fechaInspeccion)}</dd>
                          </div>
                          <div>
                            <dt>Cumplimiento</dt>
                            <dd className="inspecciones__score">{inspeccion.porcentajeCumplimiento}%</dd>
                          </div>
                        </dl>

                        <div className="inspecciones__actions">
                          {inspeccion.estado === 'borrador' && (
                            <button
                              className="inspecciones__action inspecciones__action--primary"
                              onClick={() => navigate(`/inspeccion/${inspeccion.id}`)}
                              type="button"
                            >
                              <IonIcon aria-hidden="true" icon={arrowForwardOutline} />
                              Continuar
                            </button>
                          )}
                          <button
                            className="inspecciones__action"
                            onClick={() => navigate(`/resumen/${inspeccion.id}`)}
                            type="button"
                          >
                            <IonIcon aria-hidden="true" icon={documentTextOutline} />
                            Ver resumen
                          </button>
                          <button
                            className="inspecciones__action inspecciones__action--danger"
                            onClick={() => setPendingDelete(inspeccion)}
                            type="button"
                          >
                            <IonIcon aria-hidden="true" icon={trashOutline} />
                            Eliminar
                          </button>
                        </div>
                      </article>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </div>

      <IonAlert
        buttons={[
          { text: 'Cancelar', role: 'cancel' },
          {
            text: 'Eliminar',
            role: 'destructive',
            handler: () => {
              if (pendingDelete) void eliminar(pendingDelete);
            },
          },
        ]}
        header="Eliminar inspección"
        isOpen={pendingDelete !== null}
        message={
          pendingDelete
            ? `Se eliminará ${pendingDelete.codigoReporte} de este dispositivo. Esta acción no se puede deshacer.`
            : ''
        }
        onDidDismiss={() => setPendingDelete(null)}
      />

      <IonToast
        duration={2500}
        isOpen={toast !== null}
        message={toast ?? ''}
        onDidDismiss={() => setToast(null)}
        position="top"
      />
    </PageShell>
  );
};

export default Inspecciones;
