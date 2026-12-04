import type { InspeccionSST } from '../models/sst.models';

const STORAGE_KEY = 'sst_inspecciones_locales';

export class StorageQuotaError extends Error {
  constructor() {
    super('No hay espacio disponible en el dispositivo para guardar la inspección.');
    this.name = 'StorageQuotaError';
  }
}

const guardarEnAlmacenamiento = (inspecciones: InspeccionSST[]): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(inspecciones));
  } catch {
    throw new StorageQuotaError();
  }
};

const normalizarInspeccion = (inspeccion: InspeccionSST): InspeccionSST => {
  const base = inspeccion.fechaInspeccion || new Date().toISOString();

  return {
    ...inspeccion,
    creadaEn: inspeccion.creadaEn || base,
    actualizadaEn: inspeccion.actualizadaEn || base,
  };
};

const porActualizacionDescendente = (a: InspeccionSST, b: InspeccionSST): number =>
  (Date.parse(b.actualizadaEn) || 0) - (Date.parse(a.actualizadaEn) || 0);

export class StorageService {
  static async listarInspecciones(): Promise<InspeccionSST[]> {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return (parsed as InspeccionSST[]).map(normalizarInspeccion).sort(porActualizacionDescendente);
  }

  static async obtenerInspecciones(): Promise<InspeccionSST[]> {
    return this.listarInspecciones();
  }

  static async guardarInspeccion(inspeccion: InspeccionSST): Promise<void> {
    const actuales = await this.listarInspecciones();
    const index = actuales.findIndex((i) => i.id === inspeccion.id);
    const existente = index >= 0 ? actuales[index] : undefined;
    const ahora = new Date().toISOString();

    const actualizada: InspeccionSST = {
      ...inspeccion,
      creadaEn: existente?.creadaEn || inspeccion.creadaEn || ahora,
      actualizadaEn: ahora,
      porcentajeCumplimiento: this.calcularCumplimiento(inspeccion),
      hallazgosCriticos: inspeccion.items.filter((i) => i.respuesta === 'no_cumple').length,
    };

    if (index >= 0) {
      actuales[index] = actualizada;
    } else {
      actuales.unshift(actualizada);
    }

    guardarEnAlmacenamiento(actuales);
  }

  /** Replaces the whole collection in one write; timestamps are preserved. */
  static async guardarInspecciones(inspecciones: InspeccionSST[]): Promise<void> {
    guardarEnAlmacenamiento(inspecciones.map(normalizarInspeccion));
  }

  static async obtenerInspeccionPorId(id: string): Promise<InspeccionSST | undefined> {
    const actuales = await this.listarInspecciones();
    return actuales.find((i) => i.id === id);
  }

  static async eliminarInspeccion(id: string): Promise<void> {
    const actuales = await this.listarInspecciones();
    const restantes = actuales.filter((i) => i.id !== id);

    if (restantes.length === actuales.length) return;

    guardarEnAlmacenamiento(restantes);
  }

  static calcularCumplimiento(inspeccion: InspeccionSST): number {
    const evaluables = inspeccion.items.filter((i) => i.respuesta === 'cumple' || i.respuesta === 'no_cumple');
    if (evaluables.length === 0) return 0;
    const cumplidos = evaluables.filter((i) => i.respuesta === 'cumple').length;
    return Math.round((cumplidos / evaluables.length) * 100);
  }
}
