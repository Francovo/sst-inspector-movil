# SST-Inspector Móvil

Aplicación móvil multiplataforma para digitalizar inspecciones de Seguridad y Salud en el Trabajo (SST). Permite seleccionar listas de chequeo, recorrer un formulario guiado, adjuntar evidencias, capturar la firma del responsable y consultar el resumen de cada inspección.

Proyecto académico de Énfasis en Programación Móvil — Politécnico Grancolombiano.

## Stack

- Ionic React 9 + React 19
- Vite 8 + TypeScript 5.9
- Capacitor 8 (Android)
- Tests: Vitest + Playwright
- Infra local: Docker Compose + Makefile

## Comandos

Los comandos de Node se ejecutan dentro del contenedor `dev`.

| Comando | Uso |
| --- | --- |
| `make dev` | Dev server en `http://localhost:5173` |
| `make prod` | Build de producción con nginx en `http://localhost:8080` |
| `make test` | Suite unitaria (Vitest) |
| `make test-file FILE=src/...` | Un archivo Vitest |
| `make test-e2e` | Suite E2E completa |
| `make test-e2e-file FILE=e2e/app.spec.ts` | Un archivo Playwright |
| `make lint` | ESLint + typecheck E2E + Prettier |
| `make typecheck` | `tsc --noEmit` |
| `make assets` | Build de los assets web (`npm run build`) |

> `Makefile`, `Dockerfile`, `docker-compose.yml` y `android/` son locales y están gitignoreados. Los scripts equivalentes viven en `package.json` (`test:file`, `test:e2e:file`, `build`).

## Funcionalidad

- **RF2 — Listas dinámicas:** Decreto 1072 (12 ítems / 4 categorías), Resolución 0312 (15 / 5) y Riesgos locativos (12 / 4). Los contadores se derivan del contenido.
- **RF3 — Inspección guiada:** una pregunta por pantalla, progreso, observación y evidencia opcional.
- **RF4/RF7 — Evidencias:** cámara de Capacitor en dispositivo y file input en web; se guardan como data URL asociada al ítem.
- **RF5/RF8 — Firma:** nombre, cargo y trazo en canvas.
- **RF6 — Sincronización manual:** exportación de un lote JSON y importación de un acuse. No hay API central.
- **RF9 — Historial:** `/inspecciones` lista borradores, pendientes y sincronizadas; permite continuar, ver el resumen y eliminar.
- **RF10 — Resumen:** cumplimiento, hallazgos, evidencias y firma.
- **RNF6 — Cierre validado:** exige todos los ítems respondidos, observación y evidencia en “No cumple”, y firma completa.

## Persistencia

Se usa `localStorage`:

| Clave | Contenido |
| --- | --- |
| `sst_inspecciones_locales` | Inspecciones y borradores |
| `sst_users` | Usuarios registrados |
| `sst_session` | Sesión activa |
| `sst_sync_batches` | Últimos 20 lotes de sincronización |
| `sst_device_id` | Identificador local del dispositivo |

La cuota de `localStorage` es limitada. Las fotos en base64 pueden agotarla; la app muestra un error de almacenamiento, pero una migración a IndexedDB o Filesystem queda como trabajo futuro.

## Sincronización por archivos

1. En `/sincronizacion`, “Exportar pendientes” genera `sst-sync-batch-<timestamp>.json`.
2. Un procesador externo genera un `sst-sync-receipt` con el resultado por inspección.
3. “Importar acuse” valida lote, revisión e IDs y marca las aceptadas como `sincronizada`.

El contrato completo, ejemplos y reglas están en [`docs/sync-json-contract.md`](docs/sync-json-contract.md). Para demos se incluye `tools/sync-receipt.mjs`.

## Estructura

```text
src/
  components/        Shell, header, menú, firma, stepper
  features/
    inspection/      Listas, preguntas, validación y estado
    media/           Cámara y file input
    network/         Estado de conectividad
    sync/            Contrato, lote, acuse y archivos
  models/            Modelo de inspección
  pages/             Pantallas
  services/          Auth y almacenamiento
e2e/                 Playwright
docs/                Contratos y testing
```

## Limitaciones conocidas

- No hay API central; RF6 se resuelve con intercambio manual de archivos.
- El contenido de las listas es representativo y no sustituye una auditoría legal completa.
- Solo se genera Android; no hay proyecto iOS en este repositorio.
- `localStorage` no es transaccional entre pestañas.
- El APK local es de depuración y el `applicationId` sigue siendo el de ejemplo de Ionic.
