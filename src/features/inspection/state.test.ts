import { describe, expect, test } from 'vitest';

import { siguienteEstadoTrasEdicion } from './state';

describe('siguienteEstadoTrasEdicion', () => {
  test('keeps drafts as drafts', () => {
    expect(siguienteEstadoTrasEdicion('borrador')).toBe('borrador');
  });

  test('returns pending inspections to the pending queue', () => {
    expect(siguienteEstadoTrasEdicion('pendiente_sincronizar')).toBe('pendiente_sincronizar');
  });

  test('marks synchronized inspections as pending again', () => {
    expect(siguienteEstadoTrasEdicion('sincronizada')).toBe('pendiente_sincronizar');
  });
});
