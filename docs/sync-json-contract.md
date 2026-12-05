# Contrato de sincronización por archivos (v1)

Estado: vigente para la Entrega 3 (RF6). Sustituye a la sincronización simulada como flujo
principal; la app conserva una simulación local de demostración.

## Principio

**No hay API central, ni endpoints HTTP, ni servidor de sincronización.** El intercambio es
manual mediante dos archivos JSON:

1. La app exporta un **lote** con las inspecciones pendientes válidas.
2. Un procesador externo (una persona, un script o un futuro sistema) genera un **acuse** con el
   resultado de cada inspección.
3. La app importa el acuse y actualiza su estado local.

Como no existen endpoints HTTP, **no aplican Scalar, Scribe ni Swagger/OpenAPI**. Si más adelante
se implementa un `RestSyncAdapter`, su contrato se documentará con OpenAPI 3.1 y se publicará con
Scalar; este documento seguiría siendo la referencia del intercambio por archivos.

## Nombres de archivo

| Archivo | Dirección | Nombre |
| --- | --- | --- |
| Lote | App → procesador externo | `sst-sync-batch-<timestamp>.json` |
| Acuse | Procesador externo → App | `sst-sync-receipt-<batchId>.json` |

El timestamp del lote es `exportedAt` con `:` y `.` reemplazados por `-` para que sea seguro en
todos los sistemas de archivos.

## Lote: `sst-sync-batch`

```json
{
  "type": "sst-sync-batch",
  "schemaVersion": 1,
  "batchId": "4f3c2c1e-8a5b-4f0e-9d7a-2b1c3d4e5f60",
  "exportedAt": "2026-12-04T14:30:00.000Z",
  "deviceId": "8b2a7c10-1f2e-4d3c-9a8b-7c6d5e4f3a21",
  "inspections": [
    {
      "id": "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
      "codigoReporte": "SST-2026-001",
      "empresa": "Industrias del Café S.A.S.",
      "sedeArea": "Planta Principal",
      "listaChequeoId": "decreto-1072",
      "listaChequeoTitulo": "Decreto 1072",
      "inspectorNombre": "Ana Pérez",
      "fechaInspeccion": "2026-12-04",
      "items": [
        {
          "id": "item-1",
          "codigo": "SST-01",
          "categoria": "EPP",
          "pregunta": "¿Usa el equipo de protección?",
          "guiaVerificacion": "Verificar el uso.",
          "respuesta": "cumple",
          "observacion": ""
        }
      ],
      "evidencias": [],
      "firma": {
        "nombre": "Ana Pérez",
        "cargo": "Jefa de SST",
        "firmaBase64": "data:image/png;base64,ZmlybWE=",
        "fechaFirma": "2026-12-04T14:20:00.000Z"
      },
      "estado": "pendiente_sincronizar",
      "porcentajeCumplimiento": 100,
      "hallazgosCriticos": 0,
      "creadaEn": "2026-12-04T14:00:00.000Z",
      "actualizadaEn": "2026-12-04T14:20:00.000Z"
    }
  ]
}
```

### Campos

| Campo | Tipo | Regla |
| --- | --- | --- |
| `type` | string | Siempre `sst-sync-batch`. |
| `schemaVersion` | number | Siempre `1` en esta versión. |
| `batchId` | string | UUID generado en cada exportación. Debe existir en `sst_sync_batches` para aceptar un acuse. |
| `exportedAt` | string | ISO-8601 del momento de exportación. |
| `deviceId` | string | UUID estable de la instalación; se guarda en `sst_device_id`. |
| `inspections` | array | Inspecciones completas. Cada una conserva `id`, `codigoReporte`, `actualizadaEn` y `estado: "pendiente_sincronizar"`. |

### Reglas de exportación

- Solo se incluyen inspecciones con `estado === "pendiente_sincronizar"`.
- La inspección debe pasar `validarCierre()` (respuestas completas, observación y evidencia para
  cada "no cumple", y firma del responsable).
- Las inspecciones pendientes que no pasan la validación **no se incluyen**; la app informa cuántas
  quedaron fuera y lo registra como `excluidas` en el lote local.
- El lote se registra en `sst_sync_batches` **antes** de entregar el archivo, para poder validar el
  acuse después.
- Si el usuario cierra el menú de compartir sin elegir una app, la app informa que el archivo no se
  compartió; el lote queda registrado y puede exportarse de nuevo.
- Se conservan los últimos 20 lotes. Un acuse de un lote más antiguo se rechaza como desconocido.

## Acuse: `sst-sync-receipt`

```json
{
  "type": "sst-sync-receipt",
  "schemaVersion": 1,
  "batchId": "4f3c2c1e-8a5b-4f0e-9d7a-2b1c3d4e5f60",
  "processedAt": "2026-12-04T15:00:00.000Z",
  "results": [
    {
      "inspectionId": "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
      "status": "accepted",
      "remoteId": "SST-REMOTE-001"
    },
    {
      "inspectionId": "b2c3d4e5-f6a7-4b8c-9d0e-1f2a3b4c5d6e",
      "status": "rejected",
      "error": "La firma del responsable no es legible."
    }
  ]
}
```

### Campos

| Campo | Tipo | Regla |
| --- | --- | --- |
| `type` | string | Siempre `sst-sync-receipt`. |
| `schemaVersion` | number | Siempre `1`; otra versión se rechaza. |
| `batchId` | string | Debe coincidir con un lote exportado desde este dispositivo. |
| `processedAt` | string | ISO-8601 del procesamiento. |
| `results` | array | Un resultado por inspección; `inspectionId` no puede repetirse. |
| `results[].status` | string | `accepted` o `rejected`. |
| `results[].remoteId` | string | Obligatorio cuando `status` es `accepted`. Es opaco para la app. |
| `results[].error` | string | Obligatorio cuando `status` es `rejected`. |

### Reglas de importación

- Tamaño máximo del archivo: **10 MB**. Se valida antes de leer y antes de aplicar.
- Se valida el JSON, `type`, `schemaVersion`, `batchId`, `processedAt`, `results`, `status`, los
  identificadores y los campos obligatorios de cada resultado.
- `batchId` debe existir en `sst_sync_batches`; si no, el acuse se rechaza completo.
- Una inspección solo se marca `sincronizada` si:
  - sigue en `pendiente_sincronizar`, y
  - su `actualizadaEn` coincide con la revisión guardada al exportar el lote.
- Si la inspección ya está `sincronizada`, se cuenta como **ya sincronizada** y no se modifica
  (reimportar el mismo acuse es idempotente).
- Si la inspección cambió después de exportar, no se marca y se informa el error; debe exportarse un
  lote nuevo.
- Un resultado `rejected` no modifica la inspección: solo se reporta.
- Un `inspectionId` que no existe en el dispositivo se reporta como error y no se modifica nada.
- Todos los cambios se calculan en memoria y se guardan en una sola escritura de la colección de
  inspecciones. Si falla la escritura de los metadatos del lote, se restaura la colección anterior.
  Web Storage no ofrece transacciones, así que la restauración es de mejor esfuerzo.

### Resumen que devuelve la app

```ts
{
  aceptadas: number;
  rechazadas: number;
  yaSincronizadas: number;
  errores: string[];
}
```

`aceptadas` cuenta inspecciones efectivamente marcadas como sincronizadas; `rechazadas` cuenta los
resultados `rejected` del acuse. Las inspecciones que no pudieron aplicarse por revisión cambiada,
estado distinto o ID inexistente se detallan en `errores` y no se cuentan en las otras categorías.

## Persistencia local

| Clave | Contenido |
| --- | --- |
| `sst_inspecciones_locales` | Inspecciones de la app. |
| `sst_sync_batches` | Últimos 20 lotes: `batchId`, fechas, `deviceId`, revisión (`actualizadaEn`) por inspección, `total`, `excluidas` y el último acuse aplicado. |
| `sst_device_id` | UUID estable del dispositivo. |

## Herramienta local

`tools/sync-receipt.mjs` es un generador de acuses de ejemplo para probar el flujo sin servidor. No
tiene dependencias.

```bash
# Escribe sst-sync-receipt-<batchId>.json junto al lote
node tools/sync-receipt.mjs ruta/al/sst-sync-batch-2026-12-04T14-30-00-000Z.json

# Escribe el acuse en una ruta explícita
node tools/sync-receipt.mjs lote.json acuse.json
```

Acepta todas las inspecciones del lote y genera `remoteId` con el formato `SST-REMOTE-001`,
`SST-REMOTE-002`, etc. Es un stub de demostración: no valida el cierre de las inspecciones ni
simula rechazos. Para probar un rechazo, edita el acuse generado y cambia un `status` a `rejected`
con su `error`.

## Simulación desde la app

La pantalla **Sincronización** incluye **Simular sincronización** para demostrar el flujo sin
servidor ni archivos. La app crea un lote local con las inspecciones pendientes válidas, lo registra
en `sst_sync_batches`, genera un acuse `accepted` en memoria y lo aplica con `procesarAcuse`. El
resultado es el mismo que importar un acuse: las inspecciones pasan a `sincronizada` con un
`remoteId` de ejemplo (`SST-REMOTE-001`, `SST-REMOTE-002`, …) y el lote queda con su acuse.

No envía datos ni sustituye el intercambio por archivos. Las inspecciones pendientes que no cumplen
`validarCierre()` no se sincronizan y se informan como excluidas.

## Limitaciones conocidas

- El transporte es manual: no hay reintentos, autenticación, cifrado ni resolución automática de
  conflictos.
- La única protección contra conflictos es la comparación exacta de `actualizadaEn` contra la
  revisión exportada.
- El historial de lotes se limita a 20; los acuses de lotes anteriores se rechazan.
- Los lotes incluyen evidencias y firmas en base64, por lo que pueden ser archivos grandes. El límite
  de 10 MB aplica al acuse, no al lote.
- Si se borran los datos de la app, se pierden `deviceId` e historial de lotes; los acuses viejos ya
  no se pueden aplicar.
- Los archivos contienen datos personales y evidencia fotográfica. Deben manejarse como información
  sensible.

## Versionado

`schemaVersion` es un entero. Cualquier cambio incompatible sube la versión y la app rechaza las
versiones que no conoce con un mensaje explícito.
