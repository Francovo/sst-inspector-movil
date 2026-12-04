import type { ListaChequeo } from '../../models/sst.models';

/**
 * Representative SG-SST checklists. They support a guided inspection and do not
 * claim to cover every legal requirement or replace an official audit.
 */
export const LISTAS_BASE: readonly ListaChequeo[] = [
  {
    id: 'decreto-1072',
    titulo: 'Decreto 1072',
    normativa: 'Decreto 1072 de 2015',
    descripcion:
      'Verificación representativa de los componentes del SG-SST según el Decreto 1072 de 2015. No sustituye una auditoría legal completa.',
    categorias: [
      {
        id: 'd1072-politica',
        nombre: 'Política y organización',
        items: [
          {
            id: 'd1072-01',
            codigo: 'D1072-01',
            pregunta:
              '¿La empresa cuenta con una política de SG-SST documentada, firmada y comunicada a los trabajadores?',
            guiaVerificacion:
              'Confirme la existencia, la firma, la fecha y la difusión de la política entre los trabajadores.',
          },
          {
            id: 'd1072-02',
            codigo: 'D1072-02',
            pregunta: '¿Existe un responsable del SG-SST designado y con funciones definidas?',
            guiaVerificacion:
              'Verifique el acto de designación y que las funciones del responsable estén documentadas.',
          },
          {
            id: 'd1072-03',
            codigo: 'D1072-03',
            pregunta:
              '¿El COPASST o el vigía de seguridad y salud en el trabajo está conformado y sesiona periódicamente?',
            guiaVerificacion: 'Revise el acta de conformación y las actas de reunión del periodo evaluado.',
          },
        ],
      },
      {
        id: 'd1072-planificacion',
        nombre: 'Planificación y riesgos',
        items: [
          {
            id: 'd1072-04',
            codigo: 'D1072-04',
            pregunta:
              '¿La identificación de peligros, evaluación y valoración de riesgos está actualizada y cubre todos los procesos?',
            guiaVerificacion:
              'Compruebe que la matriz incluya cada proceso y haya sido revisada en el periodo definido.',
          },
          {
            id: 'd1072-05',
            codigo: 'D1072-05',
            pregunta: '¿El plan de trabajo anual del SG-SST está documentado con metas, responsables y recursos?',
            guiaVerificacion: 'Solicite el plan y confirme que tenga actividades, responsables, fechas y presupuesto.',
          },
          {
            id: 'd1072-06',
            codigo: 'D1072-06',
            pregunta: '¿Las medidas de prevención y control de los riesgos priorizados se encuentran implementadas?',
            guiaVerificacion: 'Verifique la ejecución de los controles definidos para los riesgos de mayor nivel.',
          },
        ],
      },
      {
        id: 'd1072-ejecucion',
        nombre: 'Ejecución y capacitación',
        items: [
          {
            id: 'd1072-07',
            codigo: 'D1072-07',
            pregunta: '¿El programa de capacitación en SST se ejecuta según lo planificado y cuenta con registros?',
            guiaVerificacion: 'Revise el cronograma, los contenidos y las listas de asistencia.',
          },
          {
            id: 'd1072-08',
            codigo: 'D1072-08',
            pregunta: '¿Los trabajadores reciben inducción y reinducción en SST al ingresar o cambiar de cargo?',
            guiaVerificacion: 'Confirme los registros de inducción y reinducción por cargo o por cambio de proceso.',
          },
          {
            id: 'd1072-09',
            codigo: 'D1072-09',
            pregunta: '¿Se realizan exámenes médicos ocupacionales de acuerdo con los riesgos del cargo?',
            guiaVerificacion: 'Verifique la programación, los conceptos de aptitud y el archivo de los exámenes.',
          },
        ],
      },
      {
        id: 'd1072-verificacion',
        nombre: 'Verificación y mejora',
        items: [
          {
            id: 'd1072-10',
            codigo: 'D1072-10',
            pregunta: '¿Se miden indicadores de estructura, proceso y resultado del SG-SST?',
            guiaVerificacion: 'Revise la medición periódica de los indicadores y el análisis de sus resultados.',
          },
          {
            id: 'd1072-11',
            codigo: 'D1072-11',
            pregunta:
              '¿Los incidentes, accidentes y enfermedades laborales se investigan y generan acciones correctivas?',
            guiaVerificacion: 'Compruebe el informe del evento, el análisis de causas y las acciones definidas.',
          },
          {
            id: 'd1072-12',
            codigo: 'D1072-12',
            pregunta: '¿La alta dirección revisa periódicamente el desempeño del SG-SST y define acciones de mejora?',
            guiaVerificacion: 'Revise el acta de revisión por la dirección y el seguimiento a las decisiones.',
          },
        ],
      },
    ],
  },
  {
    id: 'resolucion-0312',
    titulo: 'Resolución 0312',
    normativa: 'Resolución 0312 de 2019',
    descripcion:
      'Muestra representativa de los Estándares Mínimos del SG-SST de la Resolución 0312 de 2019. No reemplaza la autoevaluación oficial.',
    categorias: [
      {
        id: 'r0312-recursos',
        nombre: 'Recursos',
        items: [
          {
            id: 'r0312-01',
            codigo: 'R0312-01',
            pregunta: '¿La empresa asignó los recursos humanos, técnicos y financieros para el SG-SST?',
            guiaVerificacion:
              'Confirme la disponibilidad de personal, presupuesto y medios definidos en el plan de trabajo.',
          },
          {
            id: 'r0312-02',
            codigo: 'R0312-02',
            pregunta: '¿El responsable del SG-SST cuenta con licencia vigente en seguridad y salud en el trabajo?',
            guiaVerificacion: 'Verifique la licencia, su vigencia y el acto de designación del responsable.',
          },
          {
            id: 'r0312-03',
            codigo: 'R0312-03',
            pregunta: '¿El plan anual de trabajo incluye actividades de promoción y prevención?',
            guiaVerificacion: 'Revise el plan y confirme actividades, responsables y fechas de ejecución.',
          },
        ],
      },
      {
        id: 'r0312-gestion',
        nombre: 'Gestión integral del riesgo',
        items: [
          {
            id: 'r0312-04',
            codigo: 'R0312-04',
            pregunta: '¿La empresa cuenta con una política de prevención del consumo de sustancias psicoactivas?',
            guiaVerificacion: 'Confirme la política, su divulgación y las acciones de prevención asociadas.',
          },
          {
            id: 'r0312-05',
            codigo: 'R0312-05',
            pregunta: '¿Existe un procedimiento de gestión del cambio para nuevos procesos, equipos o instalaciones?',
            guiaVerificacion: 'Verifique el procedimiento y su aplicación en los cambios recientes de la empresa.',
          },
          {
            id: 'r0312-06',
            codigo: 'R0312-06',
            pregunta:
              '¿La identificación de peligros y valoración de riesgos se realiza con participación de los trabajadores?',
            guiaVerificacion: 'Compruebe la metodología y los registros de participación de los trabajadores.',
          },
        ],
      },
      {
        id: 'r0312-salud',
        nombre: 'Salud y vigilancia epidemiológica',
        items: [
          {
            id: 'r0312-07',
            codigo: 'R0312-07',
            pregunta: '¿Se ejecuta el programa de vigilancia epidemiológica de acuerdo con los riesgos priorizados?',
            guiaVerificacion: 'Revise las actividades, la cobertura y los resultados del programa.',
          },
          {
            id: 'r0312-08',
            codigo: 'R0312-08',
            pregunta: '¿Se realizan los exámenes médicos ocupacionales y se archivan los conceptos de aptitud?',
            guiaVerificacion: 'Confirme la programación de exámenes y el archivo de los conceptos de aptitud.',
          },
        ],
      },
      {
        id: 'r0312-emergencias',
        nombre: 'Emergencias',
        items: [
          {
            id: 'r0312-09',
            codigo: 'R0312-09',
            pregunta: '¿La empresa cuenta con una brigada de emergencias conformada, capacitada y dotada?',
            guiaVerificacion: 'Verifique la conformación, la capacitación y los equipos disponibles para la brigada.',
          },
          {
            id: 'r0312-10',
            codigo: 'R0312-10',
            pregunta: '¿El plan de emergencias contempla análisis de vulnerabilidad, rutas de evacuación y simulacros?',
            guiaVerificacion: 'Revise el plan, el análisis de vulnerabilidad y los registros de simulacros realizados.',
          },
          {
            id: 'r0312-11',
            codigo: 'R0312-11',
            pregunta: '¿Se cuenta con botiquín y personal con formación en primeros auxilios?',
            guiaVerificacion: 'Confirme el inventario del botiquín y los certificados de formación del personal.',
          },
        ],
      },
      {
        id: 'r0312-reporte',
        nombre: 'Reporte y mejora',
        items: [
          {
            id: 'r0312-12',
            codigo: 'R0312-12',
            pregunta:
              '¿Se registran y reportan los accidentes de trabajo y enfermedades laborales dentro de los plazos?',
            guiaVerificacion: 'Revise los registros y las fechas de reporte ante la ARL y la autoridad competente.',
          },
          {
            id: 'r0312-13',
            codigo: 'R0312-13',
            pregunta: '¿Se investigan los incidentes y accidentes con análisis de causas y plan de acción?',
            guiaVerificacion: 'Compruebe el informe del evento, el análisis de causas y las acciones definidas.',
          },
          {
            id: 'r0312-14',
            codigo: 'R0312-14',
            pregunta: '¿Se realiza seguimiento a las acciones preventivas, correctivas y de mejora?',
            guiaVerificacion: 'Verifique el registro de acciones, sus responsables y la verificación de eficacia.',
          },
          {
            id: 'r0312-15',
            codigo: 'R0312-15',
            pregunta: '¿La autoevaluación de estándares mínimos se realizó con el instrumento vigente?',
            guiaVerificacion: 'Revise el instrumento aplicado, los resultados y el plan de acción derivado.',
          },
        ],
      },
    ],
  },
  {
    id: 'riesgos-locativos',
    titulo: 'Riesgos locativos',
    normativa: 'Inspección general',
    descripcion:
      'Inspección general de condiciones locativas en instalaciones y áreas de trabajo. Complementa, no reemplaza, la evaluación de riesgos de la empresa.',
    categorias: [
      {
        id: 'rl-orden-aseo',
        nombre: 'Orden y aseo',
        items: [
          {
            id: 'rl-01',
            codigo: 'RL-01',
            pregunta: '¿Las áreas de trabajo, pasillos y zonas de almacenamiento están ordenadas y libres de residuos?',
            guiaVerificacion: 'Recorra las áreas y confirme que pisos y pasillos estén limpios y despejados.',
          },
          {
            id: 'rl-02',
            codigo: 'RL-02',
            pregunta: '¿Los pisos son uniformes, antideslizantes y se encuentran libres de derrames?',
            guiaVerificacion: 'Revise superficies de tránsito y puntos de posible derrame de líquidos.',
          },
          {
            id: 'rl-03',
            codigo: 'RL-03',
            pregunta: '¿Existen recipientes suficientes e identificados para la separación de residuos?',
            guiaVerificacion: 'Confirme la cantidad, ubicación, identificación y estado de los recipientes.',
          },
        ],
      },
      {
        id: 'rl-estructuras',
        nombre: 'Estructuras y superficies',
        items: [
          {
            id: 'rl-04',
            codigo: 'RL-04',
            pregunta: '¿Las escaleras fijas y móviles cuentan con pasamanos, peldaños en buen estado y señalización?',
            guiaVerificacion: 'Revise pasamanos, peldaños, descansos y señalización de cada escalera.',
          },
          {
            id: 'rl-05',
            codigo: 'RL-05',
            pregunta: '¿Las plataformas, barandas y aberturas en piso cuentan con protección contra caídas?',
            guiaVerificacion: 'Verifique barandas, rodapiés y tapas de aberturas en niveles elevados.',
          },
          {
            id: 'rl-06',
            codigo: 'RL-06',
            pregunta: '¿Los techos, paredes y luminarias se encuentran sin grietas, filtraciones ni piezas sueltas?',
            guiaVerificacion:
              'Observe la parte superior de las áreas y reporte grietas, filtraciones o elementos inestables.',
          },
        ],
      },
      {
        id: 'rl-electrico',
        nombre: 'Instalaciones eléctricas',
        items: [
          {
            id: 'rl-07',
            codigo: 'RL-07',
            pregunta: '¿Los tableros eléctricos están identificados, cerrados y libres de materiales almacenados?',
            guiaVerificacion: 'Compruebe la identificación, el cierre y el despeje del frente de cada tablero.',
          },
          {
            id: 'rl-08',
            codigo: 'RL-08',
            pregunta: '¿Los tomacorrientes y cables están en buen estado y sin conductores expuestos?',
            guiaVerificacion: 'Revise tapas, aislamientos y conexiones visibles en las áreas de trabajo.',
          },
          {
            id: 'rl-09',
            codigo: 'RL-09',
            pregunta: '¿Las instalaciones eléctricas cuentan con puesta a tierra y protección diferencial?',
            guiaVerificacion: 'Verifique el sistema de puesta a tierra y los dispositivos de protección diferencial.',
          },
        ],
      },
      {
        id: 'rl-almacenamiento',
        nombre: 'Almacenamiento y tránsito',
        items: [
          {
            id: 'rl-10',
            codigo: 'RL-10',
            pregunta: '¿Los estantes y estructuras de almacenamiento son estables y respetan la capacidad de carga?',
            guiaVerificacion: 'Confirme la estabilidad, el anclaje y la carga almacenada en cada estante.',
          },
          {
            id: 'rl-11',
            codigo: 'RL-11',
            pregunta: '¿Las vías de circulación y zonas de tránsito están demarcadas y libres de obstáculos?',
            guiaVerificacion: 'Verifique la demarcación y el despeje de pasillos y zonas de tránsito.',
          },
          {
            id: 'rl-12',
            codigo: 'RL-12',
            pregunta: '¿La iluminación de pasillos, escaleras y zonas de trabajo es suficiente para la tarea?',
            guiaVerificacion:
              'Recorra las áreas y confirme que la iluminación permita ver con claridad los recorridos.',
          },
        ],
      },
    ],
  },
];

export const contarItems = (lista: ListaChequeo): number =>
  lista.categorias.reduce((total, categoria) => total + categoria.items.length, 0);
