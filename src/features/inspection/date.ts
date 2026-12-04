const SOLO_FECHA = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Date-only values come from `<input type="date">` and are calendar days, not
 * instants: parsing them as UTC would shift the day in negative time zones.
 */
export const parseFechaLocal = (value: string): Date =>
  SOLO_FECHA.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);

export const formatearFecha = (value: string, options: Intl.DateTimeFormatOptions): string => {
  const date = parseFechaLocal(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat('es-CO', options).format(date);
};
