import { describe, expect, test } from 'vitest';

import { LISTAS_BASE } from './checklists';
import { crearInspeccion } from './questions';

const USUARIO = { fullName: 'Ana Torres', company: 'ACME SST S.A.S.' };

describe('crearInspeccion', () => {
  for (const lista of LISTAS_BASE) {
    test(`builds only the items of ${lista.titulo}`, () => {
      const esperados = lista.categorias.flatMap((categoria) =>
        categoria.items.map((item) => ({ ...item, categoria: categoria.nombre })),
      );
      const inspeccion = crearInspeccion(lista.id, USUARIO);

      expect(inspeccion.listaChequeoId).toBe(lista.id);
      expect(inspeccion.listaChequeoTitulo).toBe(lista.titulo);
      expect(inspeccion.items).toHaveLength(esperados.length);
      expect(inspeccion.items.map((item) => item.id)).toEqual(esperados.map((item) => item.id));
      expect(inspeccion.items.map((item) => item.codigo)).toEqual(esperados.map((item) => item.codigo));
      expect(inspeccion.items.map((item) => item.categoria)).toEqual(esperados.map((item) => item.categoria));
      expect(inspeccion.items.every((item) => item.respuesta === null && item.observacion === '')).toBe(true);

      const idsDeLaLista = new Set(esperados.map((item) => item.id));
      const idsDeOtrasListas = LISTAS_BASE.filter((otra) => otra.id !== lista.id).flatMap((otra) =>
        otra.categorias.flatMap((categoria) => categoria.items.map((item) => item.id)),
      );

      expect(idsDeOtrasListas.length).toBeGreaterThan(0);
      expect(idsDeOtrasListas.some((id) => idsDeLaLista.has(id))).toBe(false);
      expect(inspeccion.items.some((item) => idsDeOtrasListas.includes(item.id))).toBe(false);
    });
  }

  test('returns independent item copies for each inspection', () => {
    const first = crearInspeccion('decreto-1072', USUARIO);
    const second = crearInspeccion('decreto-1072', USUARIO);
    const total = second.items.length;

    expect(first.items).not.toBe(second.items);
    expect(first.items[0]).not.toBe(second.items[0]);

    first.items[0].respuesta = 'cumple';
    first.items[0].observacion = 'Observación de la primera inspección';
    first.items.splice(0, 1);

    expect(second.items).toHaveLength(total);
    expect(second.items[0].respuesta).toBeNull();
    expect(second.items[0].observacion).toBe('');

    const third = crearInspeccion('decreto-1072', USUARIO);
    expect(third.items[0].respuesta).toBeNull();
    expect(third.items[0].observacion).toBe('');
  });

  test('keeps the report metadata and the draft state', () => {
    const inspeccion = crearInspeccion('riesgos-locativos', USUARIO);

    expect(inspeccion.id).not.toBe('');
    expect(inspeccion.codigoReporte).toMatch(/^SST-\d{4}-\d{3}$/);
    expect(inspeccion.empresa).toBe(USUARIO.company);
    expect(inspeccion.sedeArea.trim()).not.toBe('');
    expect(inspeccion.inspectorNombre).toBe(USUARIO.fullName);
    expect(inspeccion.fechaInspeccion).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(inspeccion.estado).toBe('borrador');
    expect(inspeccion.porcentajeCumplimiento).toBe(0);
    expect(inspeccion.hallazgosCriticos).toBe(0);
  });

  test('falls back to the default user and first list when data is missing', () => {
    const inspeccion = crearInspeccion('lista-inexistente', null);

    expect(inspeccion.listaChequeoId).toBe(LISTAS_BASE[0].id);
    expect(inspeccion.listaChequeoTitulo).toBe(LISTAS_BASE[0].titulo);
    expect(inspeccion.empresa).toBe('Empresa Demo SST S.A.S.');
    expect(inspeccion.inspectorNombre).toBe('Inspector SST');
    expect(inspeccion.items.length).toBeGreaterThan(0);
  });
});
