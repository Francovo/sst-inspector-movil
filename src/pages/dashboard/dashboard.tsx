import {
  IonContent,
  IonIcon,
  IonMenuToggle,
  IonPage,
  useIonRouter,
  useIonToast,
  useIonViewWillEnter,
  useIonViewWillLeave,
} from '@ionic/react';
import {
  addCircleOutline,
  barChartOutline,
  calendarOutline,
  chevronForwardOutline,
  clipboardOutline,
  cloudOfflineOutline,
  informationCircleOutline,
  leaf,
  logOutOutline,
  menuOutline,
  refreshOutline,
  shieldCheckmark,
  wifi,
} from 'ionicons/icons';
import { useEffect, useState } from 'react';

import BottomTabBar from '../../components/BottomTabBar';
import SideMenu from '../../components/SideMenu';
import { useNetworkStatus } from '../../features/network/networkContext';
import { getCurrentUser, logoutUser, type User } from '../../services/auth.service';
import { StorageService } from '../../services/storage.service';

import './dashboard.css';

const Dashboard: React.FC = () => {
  const router = useIonRouter();
  const [presentToast] = useIonToast();
  const { online } = useNetworkStatus();

  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState({ borradores: 0, pendientes: 0, sincronizadas: 0, errores: 0 });
  const [menuVisible, setMenuVisible] = useState(true);

  // Fecha actual
  const fecha = new Intl.DateTimeFormat('es-CO', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  // Obtener usuario y verificar sesión
  useEffect(() => {
    const currentUser = getCurrentUser();

    if (!currentUser) {
      router.push('/login', 'root', 'replace');
      return;
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUser(currentUser);
  }, [router]);

  // Cifras reales del almacenamiento local
  const cargarConteos = () => {
    StorageService.listarInspecciones()
      .then((inspecciones) => {
        setStats({
          borradores: inspecciones.filter((inspeccion) => inspeccion.estado === 'borrador').length,
          pendientes: inspecciones.filter((inspeccion) => inspeccion.estado === 'pendiente_sincronizar').length,
          sincronizadas: inspecciones.filter((inspeccion) => inspeccion.estado === 'sincronizada').length,
          errores: 0,
        });
      })
      .catch(() => undefined);
  };

  // Ionic mantiene la página montada al volver: refrescar en cada entrada.
  useIonViewWillEnter(() => {
    cargarConteos();
    setMenuVisible(true);
  });

  // El menú del dashboard no debe quedar huérfano cuando la página se oculta.
  useIonViewWillLeave(() => setMenuVisible(false));

  // Cerrar sesión
  const handleLogout = () => {
    logoutUser();

    presentToast({
      message: 'Sesión cerrada correctamente.',
      duration: 1500,
      color: 'success',
      position: 'bottom',
    });

    router.push('/login', 'root', 'replace');
  };

  // Evitar mostrar el Dashboard mientras se verifica la sesión
  if (!user) {
    return null;
  }

  return (
    <IonPage>
      {/* MENÚ LATERAL */}
      {menuVisible && <SideMenu menuId="dashboard-menu" contentId="dashboard-content" onLogout={handleLogout} />}

      <IonContent fullscreen className="dashboard-content">
        <main id="dashboard-content" className="dashboard-container">
          {/* HEADER */}
          <header className="dashboard-header">
            <IonMenuToggle menu="dashboard-menu" autoHide={false}>
              <button className="dashboard-menu-button" type="button" aria-label="Menú">
                <IonIcon icon={menuOutline} />
              </button>
            </IonMenuToggle>

            <div className="dashboard-logo">
              <IonIcon icon={shieldCheckmark} />
            </div>

            <div className="dashboard-brand">
              <strong>SST-Inspector Móvil</strong>
              <span>Inspecciones hoy, entornos más seguros</span>
            </div>

            <div className="connection-badge">
              <IonIcon icon={online ? wifi : cloudOfflineOutline} />

              <div>
                <strong>{online ? 'En línea' : 'Sin conexión'}</strong>
                <small>{online ? 'Conectado a internet' : 'Trabajando en este dispositivo'}</small>
              </div>
            </div>

            <button
              type="button"
              className="dashboard-menu-button"
              onClick={handleLogout}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
            >
              <IonIcon icon={logOutOutline} />
            </button>
          </header>

          {/* CONTENIDO */}
          <section className="dashboard-main">
            {/* PERFIL */}
            <article className="inspector-card">
              <div className="inspector-avatar">
                <span>👤</span>
              </div>

              <div className="inspector-information">
                <strong>¡Hola, Inspector!</strong>

                <span>{user.fullName}</span>

                <p>Tu trabajo contribuye a entornos más seguros</p>
              </div>

              <div className="dashboard-date">
                <IonIcon icon={calendarOutline} />

                <div>
                  <strong>{fecha}</strong>

                  <small>
                    Semana{' '}
                    {Math.ceil(
                      (new Date().getDate() + new Date(new Date().getFullYear(), new Date().getMonth(), 1).getDay()) /
                        7,
                    )}
                  </small>
                </div>
              </div>
            </article>

            {/* BANNER */}
            <section className="dashboard-banner">
              <div className="banner-leaf">
                <IonIcon icon={leaf} />
              </div>

              <div className="banner-text">
                <strong>
                  Prevenir hoy,
                  <br />
                  protege mañana
                </strong>

                <p>Seguridad y Salud en el Trabajo para un mejor futuro</p>
              </div>

              <div className="banner-worker">👷</div>

              <div className="banner-message">
                PERSONAS
                <br />
                SEGURAS
                <br />
                EMPRESAS
                <br />
                MÁS FUERTES
              </div>
            </section>

            {/* ACCESOS RÁPIDOS */}
            <section className="dashboard-shortcuts">
              <button
                type="button"
                className="shortcut-card shortcut-primary"
                onClick={() => router.push('/listas', 'forward', 'push')}
              >
                <IonIcon icon={addCircleOutline} />

                <strong>Nueva inspección</strong>

                <p>Inicia una nueva inspección de SST</p>

                <IonIcon icon={chevronForwardOutline} className="shortcut-arrow" />
              </button>

              <button
                type="button"
                className="shortcut-card"
                onClick={() => router.push('/inspecciones', 'forward', 'push')}
              >
                <div className="shortcut-icon-wrapper">
                  <IonIcon icon={clipboardOutline} />

                  {stats.pendientes > 0 && <span className="notification-count">{stats.pendientes}</span>}
                </div>

                <strong>Inspecciones pendientes</strong>

                <p>Revisa y continúa las inspecciones guardadas</p>

                <IonIcon icon={chevronForwardOutline} className="shortcut-arrow" />
              </button>

              <button
                type="button"
                className="shortcut-card"
                onClick={() => router.push('/resumen', 'forward', 'push')}
              >
                <IonIcon icon={barChartOutline} />

                <strong>Reportes y resumen</strong>

                <p>Consulta tus inspecciones guardadas</p>

                <IonIcon icon={chevronForwardOutline} className="shortcut-arrow" />
              </button>
            </section>

            {/* RESUMEN */}
            <section className="inspection-summary">
              <div className="summary-header">
                <IonIcon icon={barChartOutline} />

                <div>
                  <strong>Resumen de inspecciones</strong>

                  <span>Estado actual en este dispositivo</span>
                </div>
              </div>

              <div className="summary-stats">
                <div className="summary-stat">
                  <strong className="stat-pending">{stats.pendientes}</strong>
                  <span>Pendientes</span>
                </div>

                <div className="summary-stat">
                  <strong className="stat-completed">{stats.borradores}</strong>
                  <span>Borradores</span>
                </div>

                <div className="summary-stat">
                  <strong className="stat-synced">{stats.sincronizadas}</strong>
                  <span>Sincronizadas</span>
                </div>

                <div className="summary-stat">
                  <strong className="stat-errors">{stats.errores}</strong>
                  <span>Con errores</span>
                </div>
              </div>

              <button
                type="button"
                className="sync-button"
                onClick={() => router.push('/sincronizacion', 'forward', 'push')}
              >
                <IonIcon icon={refreshOutline} />
                Ver sincronización
              </button>
            </section>

            {/* ESTADO DE CONEXIÓN */}
            <section className="connection-information">
              <IonIcon icon={online ? informationCircleOutline : cloudOfflineOutline} />

              <div>
                <strong>{online ? 'Estás trabajando en línea.' : 'Estás trabajando sin conexión.'}</strong>

                <p>
                  {online
                    ? 'Puedes realizar inspecciones y guardar tus datos. Exporta el lote desde Sincronización cuando lo necesites.'
                    : 'Puedes realizar inspecciones y guardar tus datos. Exporta el lote desde Sincronización cuando quieras.'}
                </p>
              </div>
            </section>
          </section>

          {/* NAVEGACIÓN INFERIOR */}
          <BottomTabBar menuId="dashboard-menu" />
        </main>
      </IonContent>
    </IonPage>
  );
};

export default Dashboard;
