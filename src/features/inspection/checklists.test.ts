import { describe, expect, test } from 'vitest';

import { LISTAS_BASE, contarItems } from './checklists';

const TODOS_LOS_ITEMS = LISTAS_BASE.flatMap((lista) => lista.categorias.flatMap((categoria) => categoria.items));

describe('LISTAS_BASE', () => {
  test('has checklists with 4-5 categories and 12-15 items each', () => {
    expect(LISTAS_BASE).toHaveLength(3);

    for (const lista of LISTAS_BASE) {
      expect(lista.titulo.trim()).not.toBe('');
      expect(lista.normativa.trim()).not.toBe('');
      expect(lista.descripcion.trim()).not.toBe('');
      expect(lista.categorias.length).toBeGreaterThanOrEqual(4);
      expect(lista.categorias.length).toBeLessThanOrEqual(5);
      expect(contarItems(lista)).toBeGreaterThanOrEqual(12);
      expect(contarItems(lista)).toBeLessThanOrEqual(15);
      expect(contarItems(lista)).toBe(lista.categorias.flatMap((categoria) => categoria.items).length);
    }
  });

  test('every category has an id, a name and at least one item', () => {
    for (const categoria of LISTAS_BASE.flatMap((lista) => lista.categorias)) {
      expect(categoria.id.trim()).not.toBe('');
      expect(categoria.nombre.trim()).not.toBe('');
      expect(categoria.items.length).toBeGreaterThan(0);
    }
  });

  test('every item has a code, a question and a verification guide', () => {
    for (const item of TODOS_LOS_ITEMS) {
      expect(item.id.trim()).not.toBe('');
      expect(item.codigo.trim()).not.toBe('');
      expect(item.pregunta.trim()).not.toBe('');
      expect(item.guiaVerificacion.trim()).not.toBe('');
    }
  });

  test('list, category, item and code identifiers are unique', () => {
    const listaIds = LISTAS_BASE.map((lista) => lista.id);
    const categoriaIds = LISTAS_BASE.flatMap((lista) => lista.categorias.map((categoria) => categoria.id));
    const itemIds = TODOS_LOS_ITEMS.map((item) => item.id);
    const codigos = TODOS_LOS_ITEMS.map((item) => item.codigo);

    expect(new Set(listaIds).size).toBe(listaIds.length);
    expect(new Set(categoriaIds).size).toBe(categoriaIds.length);
    expect(new Set(itemIds).size).toBe(itemIds.length);
    expect(new Set(codigos).size).toBe(codigos.length);
  });

  test('counts the items per list', () => {
    for (const lista of LISTAS_BASE) {
      expect(contarItems(lista)).toBeGreaterThan(0);
    }
    expect(contarItems(LISTAS_BASE[0])).toBe(
      LISTAS_BASE[0].categorias.reduce((total, categoria) => total + categoria.items.length, 0),
    );
  });
});
