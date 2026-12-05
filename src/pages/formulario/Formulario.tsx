import { IonButton, IonIcon, IonSpinner, IonToast, useIonRouter } from '@ionic/react';
import {
  cameraOutline,
  chevronBackOutline,
  chevronForwardOutline,
  createOutline,
  shieldCheckmarkOutline,
} from 'ionicons/icons';
import type { JSX } from 'react';
import { useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';

import ErrorToast from '../../components/ErrorToast';
import PageHeading from '../../components/PageHeading';
import PageShell from '../../components/PageShell';
import { crearInspeccion } from '../../features/inspection/questions';
import { siguienteEstadoTrasEdicion } from '../../features/inspection/state';
import PhotoFileInput from '../../features/media/PhotoFileInput';
import type { CapturedPhoto } from '../../features/media/photoCapture';
import { usePhotoCapture } from '../../features/media/usePhotoCapture';
import type { EstadoRespuesta, EvidenciaFotografica, InspeccionSST, ItemChequeo } from '../../models/sst.models';
import { getCurrentUser } from '../../services/auth.service';
import { StorageQuotaError, StorageService } from '../../services/storage.service';

import './Formulario.css';

const OPTIONS: readonly {
  value: Exclude<EstadoRespuesta, null>;
  label: string;
}[] = [
  { value: 'cumple', label: 'Cumple' },
  { value: 'no_cumple', label: 'No cumple' },
  { value: 'no_aplica', label: 'No aplica' },
];

type FormLocationState = {
  listaId?: string;
  inspectionId?: string;
  startItemId?: string;
};

/**
 * Guided inspection flow: one question per screen, with progress, answer,
 * observation and an optional photo. The inspection is persisted as a draft
 * after every change so Firma and Resumen can read it from the shared storage.
 */
const FormularioEditor = ({ initial, startItemId }: { initial: InspeccionSST; startItemId?: string }): JSX.Element => {
  const router = useIonRouter();
  const [inspeccion, setInspeccion] = useState<InspeccionSST>(initial);
  const [index, setIndex] = useState(() => {
    const requested = startItemId ? initial.items.findIndex((item) => item.id === startItemId) : -1;
    if (requested >= 0) return requested;

    const firstUnanswered = initial.items.findIndex((item) => item.respuesta === null);
    return firstUnanswered >= 0 ? firstUnanswered : 0;
  });
  const [toast, setToast] = useState<string | null>(null);

  const itemActual = inspeccion.items[index];
  const total = inspeccion.items.length;
  const progress = total > 0 ? Math.round(((index + 1) / total) * 100) : 0;
  const lastItem = index >= total - 1;
  const evidenciaActual = inspeccion.evidencias.find((evidencia) => evidencia.itemId === itemActual?.id);

  const save = async (next: InspeccionSST): Promise<boolean> => {
    try {
      await StorageService.guardarInspeccion(next);
      return true;
    } catch (error) {
      setToast(
        error instanceof StorageQuotaError
          ? 'No hay espacio en el dispositivo. Libera espacio e intenta de nuevo.'
          : 'No se pudo guardar la inspección. Intenta de nuevo.',
      );
      return false;
    }
  };

  const persist = (next: InspeccionSST) => {
    setInspeccion(next);
    void save(next);
  };

  const updateItem = (changes: Partial<ItemChequeo>) => {
    const next: InspeccionSST = {
      ...inspeccion,
      items: inspeccion.items.map((item, position) => (position === index ? { ...item, ...changes } : item)),
    };

    persist(next);
  };

  const handlePhoto = (photo: CapturedPhoto) => {
    if (!itemActual) return;

    const evidencia: EvidenciaFotografica = {
      id: `ev-${Date.now()}`,
      itemId: itemActual.id,
      imagenBase64OPath: photo.dataUrl,
      descripcionHallazgo: itemActual.observacion.trim() || itemActual.pregunta,
      fechaCaptura: new Date().toISOString(),
    };

    persist({
      ...inspeccion,
      evidencias: [...inspeccion.evidencias.filter((item) => item.itemId !== itemActual.id), evidencia],
    });
  };

  const { capture, inputRef, handleFileChange, error, clearError } = usePhotoCapture({
    onPhoto: handlePhoto,
  });

  const handleObservation = (value: string) => {
    setInspeccion((current) => ({
      ...current,
      items: current.items.map((item, position) => (position === index ? { ...item, observacion: value } : item)),
    }));
  };

  const handleSaveObservation = () => {
    void save(inspeccion);
  };

  const handleRemovePhoto = () => {
    if (!itemActual) return;

    persist({
      ...inspeccion,
      evidencias: inspeccion.evidencias.filter((evidencia) => evidencia.itemId !== itemActual.id),
    });
  };

  const handleNext = async () => {
    if (!itemActual?.respuesta) {
      setToast('Selecciona una respuesta antes de continuar.');
      return;
    }

    const updated: InspeccionSST = { ...inspeccion, estado: siguienteEstadoTrasEdicion(inspeccion.estado) };
    if (!(await save(updated))) return;

    setInspeccion(updated);

    if (lastItem) {
      router.push(`/firma/${updated.id}`);
      return;
    }

    setIndex((current) => Math.min(current + 1, total - 1));
  };

  const handlePrevious = async () => {
    if (index === 0) return;

    if (!(await save(inspeccion))) return;

    setIndex((current) => Math.max(current - 1, 0));
  };

  return (
    <>
      <div className="inspeccion">
        <PageHeading subtitle="Revisa y responde cada ítem de la lista de chequeo" title="Formulario de inspección" />

        <section aria-label="Progreso de la inspección" className="sst-card inspeccion__progress">
          <div className="inspeccion__progress-row">
            <span>
              Pregunta {index + 1} de {total}
            </span>
            <span>{progress}% completado</span>
          </div>
          <span className="inspeccion__bar">
            <span style={{ width: `${progress}%` }} />
          </span>
        </section>

        {itemActual && (
          <section className="sst-card inspeccion__card">
            <div className="inspeccion__meta">
              <span className="inspeccion__category">
                <IonIcon aria-hidden="true" icon={shieldCheckmarkOutline} />
                {itemActual.categoria}
              </span>
              <span className="inspeccion__id">ID: {itemActual.codigo}</span>
            </div>

            <div className="inspeccion__copy">
              <h3 className="inspeccion__prompt">{itemActual.pregunta}</h3>
              <p className="inspeccion__help">{itemActual.guiaVerificacion}</p>
            </div>

            <div aria-label="Respuesta del ítem" className="inspeccion__options" role="group">
              {OPTIONS.map((option) => {
                const selected = itemActual.respuesta === option.value;

                return (
                  <button
                    aria-pressed={selected}
                    className={`inspeccion__option${selected ? ' inspeccion__option--active' : ''}`}
                    key={option.value}
                    onClick={() => updateItem({ respuesta: option.value })}
                    type="button"
                  >
                    {selected && <span aria-hidden="true" className="inspeccion__option-dot" />}
                    {option.label}
                  </button>
                );
              })}
            </div>

            <div className="inspeccion__observation">
              <div className="inspeccion__observation-head">
                <label htmlFor="inspeccion-observacion">
                  <IonIcon aria-hidden="true" icon={createOutline} />
                  Observación (opcional)
                </label>
                <span>Máx. 500 caracteres</span>
              </div>
              <textarea
                className="sst-textarea"
                id="inspeccion-observacion"
                maxLength={500}
                onBlur={handleSaveObservation}
                onChange={(event) => handleObservation(event.target.value)}
                placeholder="Escriba aquí su observación..."
                rows={2}
                value={itemActual.observacion}
              />
              <span className="inspeccion__counter">{itemActual.observacion.length}/500</span>
            </div>

            {evidenciaActual ? (
              <div className="inspeccion__evidence-preview">
                <img alt="Evidencia del ítem" src={evidenciaActual.imagenBase64OPath} />
                <div className="inspeccion__evidence-actions">
                  <button onClick={() => void capture('prompt')} type="button">
                    Cambiar foto
                  </button>
                  <button onClick={handleRemovePhoto} type="button">
                    Quitar
                  </button>
                </div>
              </div>
            ) : (
              <button className="inspeccion__evidence" onClick={() => void capture('prompt')} type="button">
                <span className="inspeccion__evidence-left">
                  <span aria-hidden="true" className="inspeccion__evidence-icon">
                    <IonIcon icon={cameraOutline} />
                  </span>
                  <span>
                    <p>Agregar evidencia</p>
                    <small>Toma una foto o adjunta una imagen</small>
                  </span>
                </span>
                <IonIcon aria-hidden="true" icon={chevronForwardOutline} />
              </button>
            )}

            <PhotoFileInput inputRef={inputRef} onChange={handleFileChange} />
            <ErrorToast message={error} onDismiss={clearError} />
          </section>
        )}

        <nav aria-label="Navegación entre preguntas" className="inspeccion__nav">
          <button
            className="inspeccion__nav-btn"
            disabled={index === 0}
            onClick={() => void handlePrevious()}
            type="button"
          >
            <IonIcon aria-hidden="true" icon={chevronBackOutline} />
            <span className="inspeccion__nav-copy">
              <strong>Anterior</strong>
              <small>{index > 0 ? `Pregunta ${index} de ${total}` : 'Inicio de la lista'}</small>
            </span>
          </button>

          <button
            className="inspeccion__nav-btn inspeccion__nav-btn--next"
            onClick={() => void handleNext()}
            type="button"
          >
            <span className="inspeccion__nav-copy">
              <strong>{lastItem ? 'Firmar' : 'Siguiente'}</strong>
              <small>{lastItem ? 'Continuar a la firma' : `Pregunta ${index + 2} de ${total}`}</small>
            </span>
            <IonIcon aria-hidden="true" icon={chevronForwardOutline} />
          </button>
        </nav>
      </div>

      <IonToast
        duration={2500}
        isOpen={toast !== null}
        message={toast ?? ''}
        onDidDismiss={() => setToast(null)}
        position="top"
      />
    </>
  );
};

const Formulario = (): JSX.Element => {
  const router = useIonRouter();
  const location = useLocation();
  const { id } = useParams<{ id?: string }>();
  const {
    listaId: listaIdFromState,
    inspectionId,
    startItemId: startItemIdFromState,
  } = (location.state ?? {}) as FormLocationState;
  const search = new URLSearchParams(location.search);
  const listaId = search.get('lista') ?? listaIdFromState;
  const startItemId = search.get('item') ?? startItemIdFromState;
  const targetId = id ?? inspectionId;

  const [inspeccion, setInspeccion] = useState<InspeccionSST | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    // Ionic mantiene la página montada al volver: no cargar datos si ya no está activa.
    if (!location.pathname.startsWith('/inspeccion')) return;

    let active = true;

    // Ionic puede reutilizar la página al cambiar de id/lista: reiniciar la carga.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    setNotFound(false);

    if (targetId) {
      StorageService.obtenerInspeccionPorId(targetId)
        .then((stored) => {
          if (!active) return;
          if (stored) setInspeccion(stored);
          else setNotFound(true);
          setLoading(false);
        })
        .catch(() => {
          if (active) {
            setNotFound(true);
            setLoading(false);
          }
        });
    } else if (listaId) {
      setInspeccion(crearInspeccion(listaId, getCurrentUser()));
      setLoading(false);
    } else {
      // Opened from the "Inspecciones" tab: continue the latest draft.
      StorageService.obtenerInspecciones()
        .then((items) => {
          if (!active) return;
          const draft = items.find((item) => item.estado === 'borrador') ?? items[0] ?? null;

          if (draft) setInspeccion(draft);
          else router.navigateRoot('/listas');

          setLoading(false);
        })
        .catch(() => {
          if (active) setLoading(false);
        });
    }

    return () => {
      active = false;
    };
  }, [location.pathname, targetId, listaId, router]);

  return (
    <PageShell header={{ backTo: '/listas' }}>
      {loading ? (
        <div className="inspeccion inspeccion--center">
          <IonSpinner name="crescent" />
          <p>Cargando la inspección…</p>
        </div>
      ) : notFound || !inspeccion ? (
        <div className="inspeccion inspeccion--center">
          <h2 className="inspeccion__empty-title">No hay una inspección en curso</h2>
          <p className="inspeccion__help">Selecciona una lista de chequeo para comenzar.</p>
          <IonButton className="sst-action" expand="block" routerLink="/listas">
            Ver listas de chequeo
          </IonButton>
        </div>
      ) : (
        // Reabrir la página reutilizada con un ítem concreto exige reiniciar el editor.
        <FormularioEditor
          initial={inspeccion}
          key={`${inspeccion.id}-${startItemId ?? ''}`}
          startItemId={startItemId}
        />
      )}
    </PageShell>
  );
};

export default Formulario;
