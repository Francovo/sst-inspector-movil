import { IonButton, IonIcon, IonSpinner, IonToast, useIonRouter } from '@ionic/react';
import {
  arrowForwardOutline,
  briefcaseOutline,
  checkmarkCircle,
  createOutline,
  personOutline,
  warning,
} from 'ionicons/icons';
import type { JSX } from 'react';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

import PageHeading from '../../components/PageHeading';
import PageShell from '../../components/PageShell';
import SignaturePad from '../../components/SignaturePad';
import Stepper from '../../components/Stepper';
import TextField from '../../components/form/TextField';
import { primerItemInvalido, validarCierre, type ResultadoValidacion } from '../../features/inspection/validation';
import { lightImpact } from '../../features/native/haptics';
import type { InspeccionSST } from '../../models/sst.models';
import { StorageQuotaError, StorageService } from '../../services/storage.service';

import './Firma.css';

const STEPS = ['Inspección', 'Evidencias', 'Firma', 'Resumen'] as const;

type FirmaLocationState = {
  inspectionId?: string;
};

/**
 * Signature step of the guided inspection flow.
 * It loads the inspection draft saved by the form, registers the responsible
 * person's signature and moves the report to "pendiente de sincronizar".
 */
const Firma = (): JSX.Element => {
  const navigate = useNavigate();
  const router = useIonRouter();
  const location = useLocation();
  const { id } = useParams<{ id?: string }>();
  const { inspectionId } = (location.state ?? {}) as FirmaLocationState;
  const targetId = id ?? inspectionId;

  const [inspeccion, setInspeccion] = useState<InspeccionSST | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [nombre, setNombre] = useState('');
  const [cargo, setCargo] = useState('Inspector SST');
  const [firma, setFirma] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [resultado, setResultado] = useState<ResultadoValidacion | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const load = async () => {
      let stored: InspeccionSST | null;

      if (targetId) {
        stored = (await StorageService.obtenerInspeccionPorId(targetId)) ?? null;
      } else {
        const items = await StorageService.obtenerInspecciones();
        stored = items.find((item) => item.estado === 'borrador') ?? items[0] ?? null;
      }

      if (!active) return;

      setInspeccion(stored);

      if (stored) {
        setNombre(stored.firma?.nombre ?? stored.inspectorNombre ?? '');
        setCargo(stored.firma?.cargo ?? 'Inspector SST');
        setFirma(stored.firma?.firmaBase64 ?? null);
      }

      setLoading(false);
    };

    load().catch(() => {
      if (active) {
        setLoadError(true);
        setLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, [targetId]);

  const handleSave = async () => {
    if (!inspeccion) return;

    const updated: InspeccionSST = {
      ...inspeccion,
      inspectorNombre: nombre.trim(),
      firma: {
        nombre: nombre.trim(),
        cargo: cargo.trim(),
        firmaBase64: firma ?? '',
        fechaFirma: new Date().toISOString(),
      },
      estado: 'pendiente_sincronizar',
    };

    const cierre = validarCierre(updated);

    if (!cierre.valida) {
      setResultado(cierre);
      setToast('No se puede cerrar la inspección: revisa los pendientes.');
      return;
    }

    setResultado(null);
    setSaving(true);

    try {
      await StorageService.guardarInspeccion(updated);
      lightImpact();
      navigate(`/resumen/${updated.id}`);
    } catch (error) {
      setToast(
        error instanceof StorageQuotaError
          ? 'No hay espacio en el dispositivo. Libera espacio e intenta de nuevo.'
          : 'No se pudo guardar la firma. Intenta de nuevo.',
      );
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <PageShell header={{ backTo: '/inspeccion' }}>
        <div className="firma firma--center">
          <IonSpinner name="crescent" />
          <p>Cargando la inspección…</p>
        </div>
      </PageShell>
    );
  }

  if (!inspeccion) {
    return (
      <PageShell header={{ backTo: '/inspeccion' }}>
        <div className="firma firma--center">
          <h2 className="firma__empty-title">No hay una inspección para firmar</h2>
          <p>
            {loadError
              ? 'No se pudo leer la inspección guardada. Intenta de nuevo.'
              : 'Completa el formulario antes de registrar la firma.'}
          </p>
          <IonButton className="sst-action" expand="block" routerLink="/listas">
            Ver listas de chequeo
          </IonButton>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell header={{ backTo: '/inspeccion' }}>
      <div className="firma">
        <Stepper current={3} steps={STEPS} />

        <PageHeading
          icon={createOutline}
          subtitle="Confirma la información de la inspección con tu firma."
          title="Firma digital"
        />

        <p className="firma__context">
          {inspeccion.codigoReporte} · {inspeccion.listaChequeoTitulo}
        </p>

        <section aria-labelledby="responsable-title" className="sst-card firma__card">
          <div className="firma__card-head">
            <IonIcon aria-hidden="true" icon={personOutline} />
            <h3 id="responsable-title">Responsable de la inspección</h3>
          </div>

          <TextField
            icon={personOutline}
            id="responsable-nombre"
            label="Nombre *"
            onChange={(event) => {
              setNombre(event.target.value);
              setResultado(null);
            }}
            placeholder="Ingresa tu nombre completo"
            type="text"
            value={nombre}
          />

          <TextField
            icon={briefcaseOutline}
            id="responsable-cargo"
            label="Cargo *"
            onChange={(event) => {
              setCargo(event.target.value);
              setResultado(null);
            }}
            placeholder="Ingresa tu cargo o rol"
            type="text"
            value={cargo}
          />

          <div className="sst-field">
            <span className="sst-field__label">Firma del responsable *</span>
            <SignaturePad
              onClear={() => {
                setFirma(null);
                setResultado(null);
              }}
              onSave={(signature) => {
                setFirma(signature);
                setResultado(null);
                lightImpact();
              }}
            />
          </div>

          {firma && (
            <p className="firma__feedback" role="status">
              <IonIcon aria-hidden="true" icon={checkmarkCircle} />
              Firma capturada correctamente.
            </p>
          )}
        </section>

        {resultado && !resultado.valida && (
          <section aria-labelledby="firma-cierre-title" className="sst-card firma__errors" role="alert">
            <div className="firma__errors-head">
              <IonIcon aria-hidden="true" icon={warning} />
              <h3 id="firma-cierre-title">No se puede cerrar la inspección</h3>
            </div>
            <p className="firma__errors-hint">Corrige estos pendientes antes de continuar:</p>
            <ul className="firma__errors-list">
              {resultado.errores.map((error, position) => (
                <li key={`${error.codigo}-${error.itemId ?? 'firma'}-${position}`}>{error.mensaje}</li>
              ))}
            </ul>
            <IonButton
              className="sst-action sst-action--ghost"
              expand="block"
              fill="outline"
              onClick={() => {
                const itemId = primerItemInvalido(resultado);
                const query = itemId ? `?item=${encodeURIComponent(itemId)}` : '';

                // Reiniciar la pila evita reutilizar una página cacheada que Ionic deja invisible.
                router.navigateRoot(`/inspeccion/${inspeccion.id}${query}`);
              }}
            >
              <IonIcon aria-hidden="true" icon={createOutline} slot="start" />
              Revisar inspección
            </IonButton>
          </section>
        )}

        <IonButton
          className="sst-action sst-action--cta"
          color="success"
          disabled={saving}
          expand="block"
          onClick={() => void handleSave()}
        >
          {saving ? 'Guardando…' : 'Continuar al resumen'}
          <IonIcon aria-hidden="true" icon={arrowForwardOutline} slot="end" />
        </IonButton>

        <IonToast
          duration={2500}
          isOpen={toast !== null}
          message={toast ?? ''}
          onDidDismiss={() => setToast(null)}
          position="top"
        />
      </div>
    </PageShell>
  );
};

export default Firma;
