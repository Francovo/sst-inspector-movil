import { describe, expect, test } from 'vitest';

import { formatearFecha, parseFechaLocal } from './date';

describe('parseFechaLocal', () => {
  test('keeps a date-only value on the same local day', () => {
    const date = parseFechaLocal('2026-12-04');

    expect(date.getFullYear()).toBe(2026);
    expect(date.getMonth()).toBe(11);
    expect(date.getDate()).toBe(4);
  });
});

describe('formatearFecha', () => {
  test('formats a full ISO timestamp', () => {
    expect(formatearFecha('2026-12-04T10:00:00.000Z', { dateStyle: 'long' })).toContain('2026');
  });

  test('returns the original value for an invalid date', () => {
    expect(formatearFecha('no-es-fecha', { dateStyle: 'long' })).toBe('no-es-fecha');
  });
});
