import type { InspeccionSST, ItemChequeo } from '../../models/sst.models';

import { LISTAS_BASE } from './checklists';

/**
 * Builds a draft inspection with independent copies of the selected list's items.
 */
export const crearInspeccion = (
  listaId: string | undefined,
  user: { fullName: string; company: string } | null,
): InspeccionSST => {
  const lista = LISTAS_BASE.find((item) => item.id === listaId) ?? LISTAS_BASE[0];
  const sequence = String(Math.floor(Math.random() * 900) + 100);
  const now = new Date().toISOString();

  const items: ItemChequeo[] = lista.categorias.flatMap((categoria) =>
    categoria.items.map((item) => ({
      ...item,
      categoria: categoria.nombre,
      respuesta: null,
      observacion: '',
    })),
  );

  return {
    id: crypto.randomUUID(),
    codigoReporte: `SST-${new Date().getFullYear()}-${sequence}`,
    empresa: user?.company || 'Empresa Demo SST S.A.S.',
    sedeArea: 'Planta Principal - Área Operativa',
    listaChequeoId: lista.id,
    listaChequeoTitulo: lista.titulo,
    inspectorNombre: user?.fullName || 'Inspector SST',
    fechaInspeccion: new Date().toISOString().split('T')[0],
    items,
    evidencias: [],
    estado: 'borrador',
    porcentajeCumplimiento: 0,
    hallazgosCriticos: 0,
    creadaEn: now,
    actualizadaEn: now,
  };
};
