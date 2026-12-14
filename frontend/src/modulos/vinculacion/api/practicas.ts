import { cliente, RUTA_BASE } from '@/compartido/api/cliente'
import type { FotoElegida } from '@/compartido/encabezados/FormFotoEncabezado'
import type { DatosOferta } from '../esquema/ofertaSchema'
import type { DatosPracticas } from '../esquema/practicasSchema'
import type { CategoriaDocumentos, InformacionPracticas, OfertaPracticaPanel } from '../tipos'

export const obtenerPracticas = () => cliente.get<InformacionPracticas>('/practicas').then((r) => r.data)

/** La categoría viaja como número, o vacía si no se eligió ninguna. */
export const guardarPracticas = ({ categoria_documentos_id, ...datos }: DatosPracticas) =>
  cliente
    .put<InformacionPracticas>('/gestion/practicas', { ...datos, categoria_documentos_id: categoria_documentos_id === '' ? null : Number(categoria_documentos_id) })
    .then((r) => r.data)

/** Foto del encabezado de la página: reemplaza la anterior. Quitarla vuelve a la predeterminada. */
export const subirFotoPracticas = ({ archivo, descripcion }: FotoElegida) => {
  const datos = new FormData()
  datos.append('foto', archivo)
  datos.append('foto_descripcion', descripcion)
  return cliente.post<InformacionPracticas>('/gestion/practicas/foto', datos).then((r) => r.data)
}

export const quitarFotoPracticas = () => cliente.delete<InformacionPracticas>('/gestion/practicas/foto').then((r) => r.data)

// ---------- Ofertas de práctica: cada cambio devuelve la lista completa del panel ----------

type ListaOfertas = { data: OfertaPracticaPanel[] }

/** Vacío viaja como null; el semestre, como número. */
const cuerpoOferta = ({ semestre_minimo, modalidad, ...datos }: DatosOferta) => ({
  ...datos,
  modalidad: modalidad === '' ? null : modalidad,
  semestre_minimo: semestre_minimo === '' ? null : Number(semestre_minimo),
})

export const obtenerOfertasPractica = () => cliente.get<ListaOfertas>('/gestion/practicas/ofertas').then((r) => r.data.data)

export const crearOfertaPractica = (datos: DatosOferta) =>
  cliente.post<ListaOfertas>('/gestion/practicas/ofertas', cuerpoOferta(datos)).then((r) => r.data.data)

export const actualizarOfertaPractica = (id: number, datos: DatosOferta) =>
  cliente.put<ListaOfertas>(`/gestion/practicas/ofertas/${id}`, cuerpoOferta(datos)).then((r) => r.data.data)

export const eliminarOfertaPractica = (id: number) =>
  cliente.delete<ListaOfertas>(`/gestion/practicas/ofertas/${id}`).then((r) => r.data.data)

export const obtenerCategoriasDocumentos = () =>
  cliente.get<{ data: CategoriaDocumentos[] }>('/gestion/practicas/categorias').then((r) => r.data.data)

export const enlaceDescarga = (id: number) => `${RUTA_BASE}/api/documentos/${id}/descargar`
