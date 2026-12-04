import type { EstadoInspeccion } from '../../models/sst.models';

/**
 * Editing a report always returns it to the pending queue, except for drafts,
 * which stay drafts until the signature is captured.
 */
export const siguienteEstadoTrasEdicion = (estado: EstadoInspeccion): EstadoInspeccion =>
  estado === 'borrador' ? 'borrador' : 'pendiente_sincronizar';
