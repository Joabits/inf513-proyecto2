/**
 * Modalidades de graduación, en el orden en que se ofrecen. Las mismas que Model::MODALIDADES en el servidor
 * (app/Modulos/Graduados/Model.php): si cambian allá, cambian aquí. Las usan el panel, Mis datos y la solicitud de cuenta.
 */
export const MODALIDADES = ['Tesis de Grado', 'Proyecto de Grado', 'Examen de Grado', 'Trabajo Dirigido', 'Graduación por Excelencia'] as const

export type Modalidad = (typeof MODALIDADES)[number]

export const esModalidad = (valor: string): valor is Modalidad => (MODALIDADES as readonly string[]).includes(valor)

/** Opciones para el Selector del portal. */
export const OPCIONES_MODALIDAD = MODALIDADES.map((modalidad) => ({ valor: modalidad, etiqueta: modalidad }))
