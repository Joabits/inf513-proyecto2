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

/** Lo que se guarda: los datos del formulario y, aparte, la imagen elegida o el pedido de quitar la que tiene. */
export interface EnvioOferta {
  datos: DatosOferta
  imagen: File | null
  quitarImagen: boolean
}

/** Va como multipart por la imagen: lo vacío viaja como '' (el servidor lo guarda como null) y el sí o no, como 1 o 0. */
function formularioOferta({ datos, imagen, quitarImagen }: EnvioOferta) {
  const formulario = new FormData()
  for (const [campo, valor] of Object.entries(datos)) {
    formulario.append(campo, typeof valor === 'boolean' ? (valor ? '1' : '0') : valor)
  }
  if (imagen) formulario.append('imagen', imagen)
  if (quitarImagen) formulario.append('quitar_imagen', '1')
  return formulario
}

export const obtenerOfertasPractica = () => cliente.get<ListaOfertas>('/gestion/practicas/ofertas').then((r) => r.data.data)

export const crearOfertaPractica = (envio: EnvioOferta) =>
  cliente.post<ListaOfertas>('/gestion/practicas/ofertas', formularioOferta(envio)).then((r) => r.data.data)

/** Por POST con _method=PUT: PHP no lee archivos en un PUT. */
export function actualizarOfertaPractica(id: number, envio: EnvioOferta) {
  const formulario = formularioOferta(envio)
  formulario.append('_method', 'PUT')
  return cliente.post<ListaOfertas>(`/gestion/practicas/ofertas/${id}`, formulario).then((r) => r.data.data)
}

export const eliminarOfertaPractica = (id: number) =>
  cliente.delete<ListaOfertas>(`/gestion/practicas/ofertas/${id}`).then((r) => r.data.data)

export const obtenerCategoriasDocumentos = () =>
  cliente.get<{ data: CategoriaDocumentos[] }>('/gestion/practicas/categorias').then((r) => r.data.data)

export const enlaceDescarga = (id: number) => `${RUTA_BASE}/api/documentos/${id}/descargar`
