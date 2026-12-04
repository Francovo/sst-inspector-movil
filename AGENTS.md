# AGENTS.md — SST-Inspector Móvil

Contexto específico del proyecto. Las reglas globales de OpenCode siguen aplicando.

## Proyecto

- Ruta: `/home/oda/Chamba/personal/universidad/programacion-movil/sst-inspector-movil`
- App Ionic React 9 + React 19 + Vite 8 + TypeScript 5.9 + Capacitor 8.
- Persistencia local en `localStorage`; no hay backend.
- Documento funcional: Entrega 2 de Énfasis en Programación Móvil (Decreto 1072 / Resolución 0312).

## Comandos

- Los comandos Node se ejecutan en Docker: `make <target>`.
- `make dev` → `http://localhost:5173`.
- `make typecheck`, `make lint`, `make test`, `make test-e2e`.
- Un archivo: `make test-file FILE=src/...` y `make test-e2e-file FILE=e2e/app.spec.ts`.
- Assets: `make assets`.
- `Makefile`, `Dockerfile`, `docker-compose.yml` y `android/` están gitignoreados; no los stagees sin decisión explícita.

## Tests

- Fase de implementación: solo el archivo indicado por la sub-fase. No ejecutar `make test` ni `make test-e2e` completos hasta el cierre.
- Unitarios junto al módulo (`*.test.ts`); E2E en `e2e/app.spec.ts`.
- Playwright MCP es QA manual; el gate automático es Playwright.
- No agregar dependencias para tests si Vitest/Playwright ya cubren el caso.

## Arquitectura

- `src/features/inspection/checklists.ts`: catálogo real de listas.
- `src/features/inspection/questions.ts`: crea inspecciones desde la lista elegida.
- `src/features/inspection/validation.ts`: reglas de cierre (RNF6).
- `src/features/inspection/state.ts`: transición de estado al editar.
- `src/features/sync/`: contrato JSON, lote, acuse y archivos.
- `src/services/storage.service.ts`: persistencia, orden, borrado y cuota.
- `src/pages/`: pantallas; `PageShell` aporta header, menú y tab bar.
- `App.tsx`: rutas; las principales tienen variante con `:id`.

## Convenciones

- TypeScript estricto; sin `any` nuevos.
- Componentes funcionales y tokens `--sst-*`.
- Fechas ISO; IDs con `crypto.randomUUID()` (fallback en `sync.batch.ts`).
- Commits convencionales en inglés, sin `Co-authored-by`.
- No commitear `.gitignore`, `imagenes-base-form/`, `test-results/` ni artefactos de `dist/`.

## Sincronización

- No hay endpoints HTTP. RF6 es export/import de `sst-sync-batch` / `sst-sync-receipt`.
- El contrato y las reglas están en `docs/sync-json-contract.md`.
- Si se agrega una API real, implementar un adaptador REST y documentarla con OpenAPI 3.1 + Scalar.

## Límites conocidos

- Fotos base64 en `localStorage` pueden agotar la cuota.
- Las listas son un subconjunto representativo, no cobertura legal total.
- No hay proyecto iOS; el APK local es debug.
