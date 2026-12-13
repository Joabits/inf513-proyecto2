import { guardarContratacion, guardarPostulacion } from '../api'
import { esquemaContratacion, esquemaPostulacion, MAXIMO_AREAS, MAXIMO_ETAPAS } from '../innova.esquema'
import type { SeccionTextoYLista } from './FormTextoYLista'

/** Pestaña «Cómo contratar» del panel: lo que ven las empresas. */
export const CONTRATACION: SeccionTextoYLista = {
  id: 'contratacion',
  titulo: 'Cómo contratar',
  descripcion: 'Las etapas se muestran numeradas junto al formulario de solicitud, en este orden.',
  etiquetaTexto: 'Texto para las empresas',
  ayudaTexto: 'Va antes de las etapas.',
  elemento: 'etapa',
  articulo: 'la',
  agregar: 'Agregar etapa',
  vacia: 'No hay etapas: la página muestra el texto y, debajo, los pasos del formulario de solicitud.',
  maximo: MAXIMO_ETAPAS,
  esquema: esquemaContratacion,
  guardar: guardarContratacion,
  claves: { texto: 'contratacion', lista: 'etapas' },
  leer: (info) => ({ texto: info.contenido?.contratacion ?? null, elementos: info.etapas }),
}

/** Pestaña «Postulación» del panel: lo que ven los estudiantes. */
export const POSTULACION: SeccionTextoYLista = {
  id: 'postulacion',
  titulo: 'Postulación de estudiantes',
  descripcion: 'Las áreas a las que pueden postularse los estudiantes. Para postularse usan el contacto de INNOVA.',
  etiquetaTexto: 'Texto para los estudiantes',
  ayudaTexto: 'Va antes de las áreas.',
  elemento: 'área',
  articulo: 'el',
  agregar: 'Agregar área',
  vacia: 'Sin áreas, la sección muestra solo el texto; sin texto ni áreas, no aparece en la página.',
  maximo: MAXIMO_AREAS,
  esquema: esquemaPostulacion,
  guardar: guardarPostulacion,
  claves: { texto: 'postulacion', lista: 'areas' },
  leer: (info) => ({ texto: info.contenido?.postulacion ?? null, elementos: info.areas }),
}
