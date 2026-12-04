import { describe, expect, test } from 'vitest';

import type { EvidenciaFotografica, FirmaResponsable, InspeccionSST, ItemChequeo } from '../../models/sst.models';

import { primerItemInvalido, validarCierre } from './validation';

const FIRMA_COMPLETA: FirmaResponsable = {
  nombre: 'Ana Pérez',
  cargo: 'Inspectora SST',
  firmaBase64: 'data:image/png;base64,firma',
  fechaFirma: '2026-11-23T10:00:00.000Z',
};

const crearItem = (overrides: Partial<ItemChequeo> = {}): ItemChequeo => ({
  id: 'item-1',
  codigo: '1.1',
  categoria: 'Recursos',
  pregunta: '¿Existe una política de SST documentada?',
  guiaVerificacion: 'Verificar el documento firmado',
  respuesta: 'cumple',
  observacion: '',
  ...overrides,
});

const crearEvidencia = (itemId: string): EvidenciaFotografica => ({
  id: `evidencia-${itemId}`,
  itemId,
  imagenBase64OPath: 'data:image/png;base64,abc',
  descripcionHallazgo: 'Hallazgo',
  fechaCaptura: '2026-11-23T10:00:00.000Z',
});

const crearInspeccion = (overrides: Partial<InspeccionSST> = {}): InspeccionSST => ({
  id: 'insp-001',
  codigoReporte: 'SST-2026-001',
  empresa: 'Industrias del Café S.A.S.',
  sedeArea: 'Planta Principal',
  listaChequeoId: 'decreto-1072',
  listaChequeoTitulo: 'Decreto 1072',
  inspectorNombre: 'Ana Pérez',
  fechaInspeccion: '2026-11-23',
  items: [crearItem()],
  evidencias: [],
  firma: FIRMA_COMPLETA,
  estado: 'borrador',
  porcentajeCumplimiento: 100,
  hallazgosCriticos: 0,
  creadaEn: '2026-11-23T08:00:00.000Z',
  actualizadaEn: '2026-11-23T10:00:00.000Z',
  ...overrides,
});

const resumenErrores = (inspeccion: InspeccionSST): [string | undefined, string][] =>
  validarCierre(inspeccion).errores.map((error) => [error.itemId, error.codigo]);

describe('validarCierre', () => {
  test('accepts a complete inspection, including no_aplica without evidence', () => {
    const inspeccion = crearInspeccion({
      items: [
        crearItem(),
        crearItem({
          id: 'item-2',
          codigo: '1.2',
          respuesta: 'no_cumple',
          observacion: 'Falta señalización en el área.',
        }),
        crearItem({ id: 'item-3', codigo: '1.3', respuesta: 'no_aplica' }),
      ],
      evidencias: [crearEvidencia('item-2')],
    });

    expect(validarCierre(inspeccion)).toEqual({ valida: true, errores: [] });
  });

  test('reports an item without an answer', () => {
    const inspeccion = crearInspeccion({ items: [crearItem({ id: 'item-7', respuesta: null })] });

    expect(validarCierre(inspeccion)).toEqual({
      valida: false,
      errores: [
        {
          itemId: 'item-7',
          codigo: 'sin_respuesta',
          mensaje: 'Responde el ítem 1.1 antes de cerrar la inspección.',
        },
      ],
    });
  });

  test('reports no_cumple without an observation', () => {
    const inspeccion = crearInspeccion({
      items: [crearItem({ respuesta: 'no_cumple', observacion: '   ' })],
      evidencias: [crearEvidencia('item-1')],
    });

    expect(resumenErrores(inspeccion)).toEqual([['item-1', 'sin_observacion']]);
  });

  test('reports no_cumple with an observation but no evidence for that item', () => {
    const inspeccion = crearInspeccion({
      items: [
        crearItem({ respuesta: 'no_cumple', observacion: 'Falta señalización.' }),
        crearItem({ id: 'item-2', codigo: '1.2' }),
      ],
      evidencias: [crearEvidencia('item-2')],
    });

    expect(resumenErrores(inspeccion)).toEqual([['item-1', 'sin_evidencia']]);
  });

  test.each<[string, Partial<FirmaResponsable>]>([
    ['nombre', { nombre: '   ' }],
    ['cargo', { cargo: '' }],
    ['trazo de la firma', { firmaBase64: ' ' }],
  ])('reports a signature missing %s', (campo, firmaParcial) => {
    const inspeccion = crearInspeccion({ firma: { ...FIRMA_COMPLETA, ...firmaParcial } });

    expect(validarCierre(inspeccion)).toEqual({
      valida: false,
      errores: [
        {
          codigo: 'sin_firma',
          mensaje: `Completa la firma del responsable. Falta: ${campo}.`,
        },
      ],
    });
  });

  test('reports a missing signature block', () => {
    const inspeccion = crearInspeccion({ firma: undefined });

    expect(validarCierre(inspeccion)).toEqual({
      valida: false,
      errores: [
        {
          codigo: 'sin_firma',
          mensaje: 'Completa la firma del responsable. Falta: nombre, cargo, trazo de la firma.',
        },
      ],
    });
  });

  test('reports all errors in a stable order', () => {
    const inspeccion = crearInspeccion({
      firma: undefined,
      items: [
        crearItem({ id: 'item-1', codigo: '1.1', respuesta: null }),
        crearItem({ id: 'item-2', codigo: '1.2', respuesta: 'no_cumple', observacion: '' }),
        crearItem({ id: 'item-3', codigo: '1.3' }),
        crearItem({
          id: 'item-4',
          codigo: '1.4',
          respuesta: 'no_cumple',
          observacion: 'Falta extintor.',
        }),
      ],
    });

    expect(resumenErrores(inspeccion)).toEqual([
      ['item-1', 'sin_respuesta'],
      ['item-2', 'sin_observacion'],
      ['item-2', 'sin_evidencia'],
      ['item-4', 'sin_evidencia'],
      [undefined, 'sin_firma'],
    ]);
  });
});

describe('primerItemInvalido', () => {
  test('returns the first item with an error', () => {
    const inspeccion = crearInspeccion({
      firma: undefined,
      items: [
        crearItem({ id: 'item-1' }),
        crearItem({ id: 'item-2', respuesta: null }),
        crearItem({ id: 'item-3', respuesta: null }),
      ],
    });

    expect(primerItemInvalido(validarCierre(inspeccion))).toBe('item-2');
  });

  test('returns undefined when only the signature is missing', () => {
    const inspeccion = crearInspeccion({ firma: undefined });

    expect(primerItemInvalido(validarCierre(inspeccion))).toBeUndefined();
  });

  test('returns undefined when the inspection is valid', () => {
    expect(primerItemInvalido(validarCierre(crearInspeccion()))).toBeUndefined();
  });
});
