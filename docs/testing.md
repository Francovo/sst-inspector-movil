# Testing — SST-Inspector Móvil

## Capas

| Capa | Herramienta | Dónde |
| --- | --- | --- |
| Unitaria | Vitest + jsdom | `src/**/*.test.ts` |
| Smoke de app | Vitest + Testing Library | `src/App.test.tsx` |
| E2E | Playwright (Pixel 7 / Mobile Chrome) | `e2e/app.spec.ts` |
| QA manual | Playwright MCP | Navegador del agente |

## Comandos

Todo se ejecuta dentro de Docker, vía `Makefile`:

```bash
make typecheck
make lint
make test-file FILE=src/features/inspection/validation.test.ts
make test-e2e-file FILE=e2e/app.spec.ts
make test
make test-e2e
make assets
```

`make test` ejecuta los unitarios (Vitest). `make test-e2e` ejecuta Playwright completo. El gate de cierre usa ambos.

## Regla por fase

- En sub-fases de implementación no se ejecuta la suite completa.
- Cada sub-fase corre solo sus archivos:
  - `make test-file FILE=...` para Vitest.
  - `make test-e2e-file FILE=e2e/app.spec.ts` para Playwright.
- Si un test compartido falla por el cambio, se corrige y se repite solo ese archivo.
- El gate completo (`make test`, `make lint`, `make typecheck`, `make assets`, `make test-e2e`) se ejecuta una vez al cierre.

## Matriz actual

| Área | Archivo |
| --- | --- |
| Catálogo de listas | `src/features/inspection/checklists.test.ts` |
| Creación de inspección | `src/features/inspection/questions.test.ts` |
| Validación de cierre | `src/features/inspection/validation.test.ts` |
| Transición de estado | `src/features/inspection/state.test.ts` |
| Persistencia | `src/services/storage.service.test.ts` |
| Lote JSON | `src/features/sync/sync.batch.test.ts` |
| Acuse JSON | `src/features/sync/sync.receipt.test.ts` |
| Compartir resumen | `src/features/inspection/shareInspection.test.ts` |
| Flujos completos | `e2e/app.spec.ts` |

## E2E

- Proyecto único: `Mobile Chrome` (Pixel 7) en `playwright.config.ts`.
- El servidor se levanta solo (`webServer`) en `http://localhost:5173`.
- Los tests siembran `localStorage` (`sst_users`, `sst_session`, `sst_inspecciones_locales`) para partir de estados deterministas.
- Para descargas (export JSON) se usa `page.waitForEvent('download')`; para importar, un archivo temporal con `setInputFiles`.

## Playwright MCP

Se usa para QA exploratoria, no como gate de CI:

1. `make dev`.
2. `browser_navigate` a `http://localhost:5173/login`.
3. `browser_resize` a 412×915.
4. Sembrar sesión con `browser_evaluate` si hace falta.
5. Recorrer dashboard → listas → formulario → foto → firma → resumen → historial → sync.
6. Revisar `browser_console_messages` y `browser_network_requests`.

## Datos de prueba

- Imagen: `public/img/inspeccion1.jpg`.
- Acuse de demo: `node tools/sync-receipt.mjs <batch.json> <receipt.json>`.
- Contrato: `docs/sync-json-contract.md`.
