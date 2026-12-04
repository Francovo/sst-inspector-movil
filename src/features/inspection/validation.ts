import type { InspeccionSST, ItemChequeo } from '../../models/sst.models';

export type CodigoValidacion = 'sin_respuesta' | 'sin_observacion' | 'sin_evidencia' | 'sin_firma';

export interface ErrorValidacion {
  itemId?: string;
  codigo: CodigoValidacion;
  mensaje: string;
}

export interface ResultadoValidacion {
  valida: boolean;
  errores: ErrorValidacion[];
}

const erroresDeItem = (item: ItemChequeo, tieneEvidencia: boolean): ErrorValidacion[] => {
  if (item.respuesta === null) {
    return [
      {
        itemId: item.id,
        codigo: 'sin_respuesta',
        mensaje: `Responde el ítem ${item.codigo} antes de cerrar la inspección.`,
      },
    ];
  }

  if (item.respuesta !== 'no_cumple') {
    return [];
  }

  const errores: ErrorValidacion[] = [];

  if (item.observacion.trim().length === 0) {
    errores.push({
      itemId: item.id,
      codigo: 'sin_observacion',
      mensaje: `Describe la observación del ítem ${item.codigo}: una respuesta "no cumple" la requiere.`,
    });
  }

  if (!tieneEvidencia) {
    errores.push({
      itemId: item.id,
      codigo: 'sin_evidencia',
      mensaje: `Adjunta al menos una foto como evidencia del ítem ${item.codigo}.`,
    });
  }

  return errores;
};

const camposDeFirmaFaltantes = (inspeccion: InspeccionSST): string[] => {
  const faltantes: string[] = [];

  if (!inspeccion.firma?.nombre.trim()) {
    faltantes.push('nombre');
  }
  if (!inspeccion.firma?.cargo.trim()) {
    faltantes.push('cargo');
  }
  if (!inspeccion.firma?.firmaBase64.trim()) {
    faltantes.push('trazo de la firma');
  }

  return faltantes;
};

export const validarCierre = (inspeccion: InspeccionSST): ResultadoValidacion => {
  const errores = inspeccion.items.flatMap((item) =>
    erroresDeItem(
      item,
      inspeccion.evidencias.some((evidencia) => evidencia.itemId === item.id),
    ),
  );

  const faltantesDeFirma = camposDeFirmaFaltantes(inspeccion);

  if (faltantesDeFirma.length > 0) {
    errores.push({
      codigo: 'sin_firma',
      mensaje: `Completa la firma del responsable. Falta: ${faltantesDeFirma.join(', ')}.`,
    });
  }

  return { valida: errores.length === 0, errores };
};

export const primerItemInvalido = (resultado: ResultadoValidacion): string | undefined =>
  resultado.errores.find((error) => error.itemId !== undefined)?.itemId;
