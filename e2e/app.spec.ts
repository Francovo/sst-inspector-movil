import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const DEMO_USER = {
  id: 'u-demo',
  fullName: 'Johan Sebastián Montealegre',
  email: 'demo@sst.co',
  password: 'demo1234',
  company: 'Industrias del Café S.A.S.',
};

const DEMO_INSPECTION = {
  id: 'insp-e2e',
  codigoReporte: 'SST-2026-001',
  empresa: 'Industrias del Café S.A.S.',
  sedeArea: 'Planta Principal',
  listaChequeoId: 'decreto-1072',
  listaChequeoTitulo: 'Decreto 1072',
  inspectorNombre: 'Johan Sebastián Montealegre',
  fechaInspeccion: '2026-11-23',
  items: [
    {
      id: 'item-1',
      codigo: 'SST-01',
      categoria: 'Elementos de Protección Personal',
      pregunta: '¿El personal utiliza casco y calzado de seguridad?',
      guiaVerificacion: 'Verificar uso correcto.',
      respuesta: 'cumple',
      observacion: '',
    },
    {
      id: 'item-2',
      codigo: 'SST-02',
      categoria: 'Señalización',
      pregunta: '¿Las rutas de evacuación están libres?',
      guiaVerificacion: 'Comprobar acceso libre.',
      respuesta: 'cumple',
      observacion: 'Pasillo B despejado.',
    },
    {
      id: 'item-3',
      codigo: 'SST-03',
      categoria: 'Orden y Aseo',
      pregunta: '¿Las superficies están libres de derrames?',
      guiaVerificacion: 'Revisar pisos y pasillos.',
      respuesta: 'no_cumple',
      observacion: '',
    },
  ],
  evidencias: [],
  firma: {
    nombre: 'Johan Sebastián Montealegre',
    cargo: 'Inspector SST Líder',
    firmaBase64: 'data:image/png;base64,abc',
    fechaFirma: '2026-11-23T10:00:00.000Z',
  },
  estado: 'pendiente_sincronizar',
  porcentajeCumplimiento: 67,
  hallazgosCriticos: 1,
  creadaEn: '2026-11-23T08:00:00.000Z',
  actualizadaEn: '2026-11-23T10:00:00.000Z',
};

/**
 * The dashboard and main's protected screens read the local session, so every
 * test that needs the app shell seeds the same demo account first.
 */
const seedUser = async (page: Page, withSession = false): Promise<void> => {
  await page.addInitScript(
    ({ user, authenticated }) => {
      localStorage.setItem('sst_users', JSON.stringify([user]));

      if (authenticated) {
        localStorage.setItem('sst_session', JSON.stringify({ userId: user.id, email: user.email }));
      }
    },
    { user: DEMO_USER, authenticated: withSession },
  );
};

const DEMO_DRAFT = {
  ...DEMO_INSPECTION,
  id: 'insp-draft',
  codigoReporte: 'SST-2026-002',
  estado: 'borrador',
  firma: undefined,
  items: DEMO_INSPECTION.items.map((item) => ({
    ...item,
    respuesta: 'cumple',
    observacion: '',
  })),
  porcentajeCumplimiento: 100,
  hallazgosCriticos: 0,
  creadaEn: '2026-11-22T08:00:00.000Z',
  actualizadaEn: '2026-11-22T09:00:00.000Z',
};

const DEMO_INCOMPLETE_DRAFT = {
  ...DEMO_DRAFT,
  id: 'insp-incomplete',
  codigoReporte: 'SST-2026-003',
  items: DEMO_DRAFT.items.map((item, position) => (position === 0 ? { ...item, respuesta: null } : item)),
  porcentajeCumplimiento: 67,
  creadaEn: '2026-11-21T08:00:00.000Z',
  actualizadaEn: '2026-11-21T09:00:00.000Z',
};

const DEMO_SYNC_INSPECTION = {
  ...DEMO_DRAFT,
  id: 'insp-sync',
  codigoReporte: 'SST-2026-004',
  estado: 'pendiente_sincronizar',
  firma: DEMO_INSPECTION.firma,
  creadaEn: '2026-11-20T08:00:00.000Z',
  actualizadaEn: '2026-11-20T10:00:00.000Z',
};

const seedInspections = async (page: Page, inspections: readonly object[]): Promise<void> => {
  const payload = JSON.stringify(inspections);

  await page.addInitScript((raw) => {
    localStorage.setItem('sst_inspecciones_locales', raw);
  }, payload);
};

const seedInspection = (page: Page): Promise<void> => seedInspections(page, [DEMO_INSPECTION]);

const seedDraft = (page: Page): Promise<void> => seedInspections(page, [DEMO_DRAFT]);

const seedIncompleteDraft = (page: Page): Promise<void> => seedInspections(page, [DEMO_INCOMPLETE_DRAFT]);

const drawSignature = async (page: Page): Promise<void> => {
  const canvas = page.locator('.sst-signature__canvas');
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  if (!box) throw new Error('No se encontró el área de firma');

  await page.mouse.move(box.x + 24, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 24, box.y + box.height / 2, { steps: 12 });
  await page.mouse.up();
};

/**
 * Ionic hides entering pages with `ion-page-invisible` (opacity: 0) until the
 * transition finishes. Playwright's visibility check ignores opacity, so a
 * stuck page looks "visible" to the tests while the user sees a blank screen.
 */
const expectVisiblePage = async (page: Page): Promise<void> => {
  await expect
    .poll(async () => {
      const opacities = await page
        .locator('ion-router-outlet > .ion-page:not(.ion-page-hidden)')
        .evaluateAll((pages) => pages.map((element) => getComputedStyle(element).opacity));

      return opacities.length > 0 && opacities.every((opacity) => opacity === '1');
    })
    .toBe(true);
};

test('lands on the login screen', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'SST-Inspector Móvil' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Inicia sesión' })).toBeVisible();
  await expect(page.getByRole('button', { name: /ingresar/i })).toBeVisible();
});

test('opens the registration screen from the login', async ({ page }) => {
  await page.goto('/login');

  await page.getByRole('link', { name: /crear cuenta/i }).click();

  await expect(page.getByRole('heading', { name: 'Registro de usuario' })).toBeVisible();
  await expect(page.getByText('Empresa', { exact: true })).toBeVisible();
});

test('signs in and reaches the dashboard', async ({ page }) => {
  await seedUser(page);
  await page.goto('/login');

  await page.locator('#login-email').fill(DEMO_USER.email);
  await page.locator('#login-password').fill(DEMO_USER.password);
  await page.getByRole('button', { name: /ingresar/i }).click();

  await expect(page.locator('.dashboard-container')).toBeVisible();
  await expect(page.getByText('¡Hola, Inspector!')).toBeVisible();
  await expect(page.getByText('Resumen de inspecciones')).toBeVisible();
});

test('fills the guided inspection form question by question', async ({ page }) => {
  await seedUser(page, true);
  await page.goto('/dashboard');

  await page.getByRole('button', { name: /nueva inspección/i }).click();
  await expect(page.getByRole('heading', { name: 'Listas de chequeo SST' })).toBeVisible();

  await page.getByRole('button', { name: 'Seleccionar' }).first().click();

  await expect(page.getByRole('heading', { name: 'Formulario de inspección' })).toBeVisible();
  await expectVisiblePage(page);

  // The checklist size is data-driven, so read the total from the progress label.
  await expect(page.getByText(/^Pregunta 1 de \d+$/)).toBeVisible();
  const total = Number((await page.getByText(/^Pregunta 1 de \d+$/).innerText()).match(/de (\d+)/)?.[1]);
  const percentAt = (question: number): number => Math.round((question / total) * 100);

  await expect(page.getByText(`${percentAt(1)}% completado`, { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Cumple', exact: true }).click();
  await page.getByRole('button', { name: /siguiente/i }).click();

  await expect(page.getByText(`Pregunta 2 de ${total}`, { exact: true })).toBeVisible();
  await expect(page.getByText(`${percentAt(2)}% completado`, { exact: true })).toBeVisible();
});

test('opens the shared side menu and returns to the dashboard', async ({ page }) => {
  await seedUser(page, true);
  await page.goto('/listas');

  await page.getByRole('button', { name: 'Abrir menú' }).click();
  const menu = page.getByRole('navigation', { name: 'Menú lateral' });
  await expect(menu).toBeVisible();

  await menu.getByRole('link', { name: 'Inicio' }).click();
  await expect(page.locator('.dashboard-container')).toBeVisible();
});

test('navigates with the shared bottom bar', async ({ page }) => {
  await seedUser(page, true);
  await page.goto('/listas');

  await page
    .getByRole('navigation', { name: 'Navegación principal' })
    .getByRole('button', { name: 'Evidencias' })
    .click();

  await expect(page.getByRole('heading', { name: 'Evidencia fotográfica' })).toBeVisible();
});

test('captures a photo from the web fallback', async ({ page }) => {
  await page.goto('/evidencias');

  await page.locator('input[type="file"]').setInputFiles('public/img/inspeccion1.jpg');

  await expect(page.locator('.evidencias-imagen')).toBeVisible();
  await expect(page.getByText('No hay fotografía seleccionada')).toHaveCount(0);
});

test('shows an empty state when there are no saved inspections', async ({ page }) => {
  await page.goto('/resumen');

  await expect(page.getByText('Aún no hay inspecciones guardadas')).toBeVisible();
  await expect(page.getByRole('link', { name: /nueva inspección/i })).toBeVisible();
});

test('shows the saved inspection in the summary', async ({ page }) => {
  await seedInspection(page);
  await page.goto('/resumen');

  await expect(page.getByText('# SST-2026-001')).toBeVisible();
  await expect(page.getByText('Decreto 1072')).toBeVisible();
  await expect(page.getByText('Firma registrada correctamente')).toBeVisible();
  await expect(page.getByText('67%')).toBeVisible();
  await expect(page.getByText('1 No conformidad')).toBeVisible();
});

test('signs a draft and reaches the summary', async ({ page }) => {
  await seedDraft(page);
  await page.goto('/firma');

  await expect(page.getByRole('heading', { name: 'Firma digital' })).toBeVisible();

  await drawSignature(page);

  await page.getByRole('button', { name: /guardar firma/i }).click();
  await expect(page.getByText('Firma capturada correctamente.')).toBeVisible();

  await page.getByRole('button', { name: /continuar al resumen/i }).click();

  await expect(page.getByRole('heading', { name: 'Resumen de inspección' })).toBeVisible();
  await expect(page.getByText('Firma registrada correctamente')).toBeVisible();
  await expectVisiblePage(page);
});

test('blocks the closure of an inspection with unanswered items', async ({ page }) => {
  await seedIncompleteDraft(page);
  await page.goto('/firma/insp-incomplete');

  await expect(page.getByRole('heading', { name: 'Firma digital' })).toBeVisible();

  await page.locator('#responsable-nombre').fill(DEMO_USER.fullName);
  await page.locator('#responsable-cargo').fill('Inspector SST');
  await drawSignature(page);
  await page.getByRole('button', { name: /guardar firma/i }).click();
  await expect(page.getByText('Firma capturada correctamente.')).toBeVisible();

  await page.getByRole('button', { name: /continuar al resumen/i }).click();

  await expect(page.getByRole('heading', { name: 'No se puede cerrar la inspección' })).toBeVisible();
  await expect(page.getByText(/Responde el ítem SST-01/)).toBeVisible();
  await expect(page).toHaveURL(/\/firma\/insp-incomplete$/);

  await page.getByRole('button', { name: /revisar inspección/i }).click();

  await expect(page).toHaveURL(/\/inspeccion\/insp-incomplete\?item=item-1$/);
  await expect(page.getByRole('heading', { name: 'Formulario de inspección' })).toBeVisible();
  await expectVisiblePage(page);
  await expect(page.getByRole('heading', { name: DEMO_INCOMPLETE_DRAFT.items[0].pregunta })).toBeVisible();
});

test('edits a saved inspection from the summary', async ({ page }) => {
  await seedInspection(page);
  await page.goto('/resumen/insp-e2e');

  await expect(page.getByRole('heading', { name: 'Resumen de inspección' })).toBeVisible();

  await page.getByRole('button', { name: /editar inspección/i }).click();

  await expect(page).toHaveURL(/\/inspeccion\/insp-e2e$/);
  await expect(page.getByRole('heading', { name: 'Formulario de inspección' })).toBeVisible();
});

test('reopens synchronization after visiting another section', async ({ page }) => {
  await seedUser(page, true);
  await seedInspection(page);
  await page.goto('/dashboard');

  await page.getByRole('button', { name: 'Ver sincronización' }).click();
  await expect(page.getByRole('heading', { name: 'Sincronización', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Inicio' }).click();
  await page.getByRole('button', { name: 'Ver sincronización' }).click();

  await expect(page.getByRole('heading', { name: 'Sincronización', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /exportar pendientes/i })).toBeVisible();
});

test('lists the saved inspections and follows their deep links', async ({ page }) => {
  await seedInspections(page, [DEMO_DRAFT, DEMO_INSPECTION]);
  await page.goto('/inspecciones');

  const pendiente = page.getByRole('article').filter({ hasText: 'SST-2026-001' });
  const borrador = page.getByRole('article').filter({ hasText: 'SST-2026-002' });
  await expect(pendiente).toBeVisible();
  await expect(borrador).toBeVisible();

  await page.getByRole('button', { name: 'Borradores' }).click();
  await expect(borrador).toBeVisible();
  await expect(pendiente).toHaveCount(0);

  await page.getByRole('button', { name: 'Pendientes' }).click();
  await expect(pendiente).toBeVisible();
  await expect(borrador).toHaveCount(0);

  await pendiente.getByRole('button', { name: 'Ver resumen' }).click();
  await expect(page).toHaveURL(/\/resumen\/insp-e2e$/);
  await expect(page.getByText('# SST-2026-001')).toBeVisible();
  await expectVisiblePage(page);

  await page.goto('/resumen/insp-draft');
  await expect(page.getByText('# SST-2026-002')).toBeVisible();
  await expect(page.getByText('# SST-2026-001')).toHaveCount(0);

  await page.goto('/inspecciones');
  await borrador.getByRole('button', { name: 'Continuar' }).click();
  await expect(page).toHaveURL(/\/inspeccion\/insp-draft$/);
  await expect(page.getByRole('heading', { name: 'Formulario de inspección' })).toBeVisible();
  await expectVisiblePage(page);

  await page.goto('/inspecciones');
  await borrador.getByRole('button', { name: 'Eliminar' }).click();

  const confirmacion = page.getByRole('alertdialog');
  await expect(confirmacion).toContainText('Se eliminará SST-2026-002');
  await confirmacion.getByRole('button', { name: 'Eliminar' }).click();

  await expect(borrador).toHaveCount(0);
  await expect(page.getByText('Inspección eliminada.')).toBeVisible();
});

test('opens the second and third inspection from the history without a blank page', async ({ page }) => {
  await seedInspections(page, [DEMO_DRAFT, DEMO_INCOMPLETE_DRAFT, DEMO_SYNC_INSPECTION]);
  await page.goto('/inspecciones');

  const second = page.getByRole('article').filter({ hasText: 'SST-2026-003' });
  await second.getByRole('button', { name: 'Continuar' }).click();
  await expect(page).toHaveURL(/\/inspeccion\/insp-incomplete$/);
  await expect(page.getByRole('heading', { name: 'Formulario de inspección' })).toBeVisible();
  await expectVisiblePage(page);

  await page.getByRole('banner').getByRole('button', { name: 'Volver' }).click();
  await expect(page).toHaveURL(/\/inspecciones$/);

  const third = page.getByRole('article').filter({ hasText: 'SST-2026-004' });
  await third.getByRole('button', { name: 'Ver resumen' }).click();
  await expect(page).toHaveURL(/\/resumen\/insp-sync$/);
  await expect(page.getByRole('heading', { name: 'Resumen de inspección' })).toBeVisible();
  await expectVisiblePage(page);
});

test('shows the checklist item counts and opens each list', async ({ page }) => {
  await seedUser(page, true);
  await page.goto('/listas');

  const decreto = page.getByRole('article').filter({ hasText: 'Decreto 1072' });
  const resolucion = page.getByRole('article').filter({ hasText: 'Resolución 0312' });

  await expect(decreto.getByText('12', { exact: true })).toBeVisible();
  await expect(resolucion.getByText('15', { exact: true })).toBeVisible();

  await resolucion.getByRole('button', { name: 'Seleccionar' }).click();
  await expect(page.getByText('Pregunta 1 de 15', { exact: true })).toBeVisible();
  await expectVisiblePage(page);

  await page.getByRole('banner').getByRole('button', { name: 'Volver' }).click();
  await expect(page.getByRole('heading', { name: 'Listas de chequeo SST' })).toBeVisible();

  await decreto.getByRole('button', { name: 'Seleccionar' }).click();
  await expect(page.getByText('Pregunta 1 de 12', { exact: true })).toBeVisible();
  await expectVisiblePage(page);
});

test('exports pending inspections and imports the receipt', async ({ page }) => {
  await seedInspections(page, [DEMO_SYNC_INSPECTION]);
  await page.goto('/sincronizacion');

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Exportar pendientes' }).click(),
  ]);

  const batchPath = await download.path();
  if (!batchPath) throw new Error('La exportación no generó un archivo');

  const batch = JSON.parse(await readFile(batchPath, 'utf8')) as {
    type: string;
    batchId: string;
    inspections: { id: string }[];
  };

  expect(batch.type).toBe('sst-sync-batch');
  expect(batch.inspections.map((inspection) => inspection.id)).toContain(DEMO_SYNC_INSPECTION.id);

  const receiptPath = join(await mkdtemp(join(tmpdir(), 'sst-e2e-')), 'sst-sync-receipt.json');
  await writeFile(
    receiptPath,
    JSON.stringify(
      {
        type: 'sst-sync-receipt',
        schemaVersion: 1,
        batchId: batch.batchId,
        processedAt: new Date().toISOString(),
        results: [{ inspectionId: DEMO_SYNC_INSPECTION.id, status: 'accepted', remoteId: 'remote-001' }],
      },
      null,
      2,
    ),
  );

  await page.locator('.sync__file').setInputFiles(receiptPath);

  await expect(page.getByText(/Acuse aplicado: 1 aceptadas/)).toBeVisible();
  await expect(page.locator('.sync__list').getByText('Sincronizada')).toBeVisible();
});

test('simulates a synchronization without a server', async ({ page }) => {
  await seedInspections(page, [DEMO_SYNC_INSPECTION]);
  await page.goto('/sincronizacion');

  await page.getByRole('button', { name: 'Simular sincronización' }).click();

  await expect(page.getByText(/Sincronización simulada: 1 inspección sincronizada/)).toBeVisible();
  await expect(page.locator('.sync__list').getByText('Sincronizada')).toBeVisible();
});

test('signs out from the shared side menu', async ({ page }) => {
  await seedUser(page, true);
  await page.goto('/listas');

  await page.getByRole('button', { name: 'Abrir menú' }).click();
  const menu = page.getByRole('navigation', { name: 'Menú lateral' });
  await menu.getByRole('button', { name: 'Cerrar sesión' }).click();

  await expect(page.getByRole('heading', { name: 'Inicia sesión' })).toBeVisible();
});
