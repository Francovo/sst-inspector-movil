#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';

const MAX_BYTES = 10 * 1024 * 1024;

const fail = (message) => {
  console.error(`Error: ${message}`);
  process.exit(1);
};

const [batchArg, receiptArg] = process.argv.slice(2);

if (!batchArg) {
  console.error('Uso: node tools/sync-receipt.mjs <batch.json> [receipt.json]');
  process.exit(1);
}

const batchPath = resolve(batchArg);
let raw;

try {
  raw = await readFile(batchPath, 'utf8');
} catch {
  fail(`no se pudo leer ${batchArg}`);
}

if (Buffer.byteLength(raw) > MAX_BYTES) {
  fail('el lote supera el límite de 10 MB');
}

let batch;

try {
  batch = JSON.parse(raw);
} catch {
  fail('el lote no contiene JSON válido');
}

if (batch === null || typeof batch !== 'object' || Array.isArray(batch)) {
  fail('el lote debe ser un objeto JSON');
}

if (batch.type !== 'sst-sync-batch') {
  fail('type debe ser "sst-sync-batch"');
}

if (batch.schemaVersion !== 1) {
  fail('schemaVersion debe ser 1');
}

if (typeof batch.batchId !== 'string' || batch.batchId.trim().length === 0) {
  fail('batchId es obligatorio');
}

if (!Array.isArray(batch.inspections)) {
  fail('inspections debe ser un arreglo');
}

const results = batch.inspections.map((inspection, index) => {
  if (inspection === null || typeof inspection !== 'object' || typeof inspection.id !== 'string' || !inspection.id) {
    fail(`inspections[${index}].id es obligatorio`);
  }

  return {
    inspectionId: inspection.id,
    status: 'accepted',
    remoteId: `SST-REMOTE-${String(index + 1).padStart(3, '0')}`,
  };
});

const receipt = {
  type: 'sst-sync-receipt',
  schemaVersion: 1,
  batchId: batch.batchId,
  processedAt: new Date().toISOString(),
  results,
};

const destination = receiptArg
  ? resolve(receiptArg)
  : join(dirname(batchPath), `sst-sync-receipt-${batch.batchId}.json`);

await writeFile(destination, `${JSON.stringify(receipt, null, 2)}\n`, 'utf8');
console.log(`Acuse escrito en ${destination} (${results.length} resultados).`);
