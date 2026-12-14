/** Foto del encabezado que sube la Carrera. Igual que FotoEncabezadoRequest (backend): si cambia allá, cambia aquí. */
const TIPOS = ['image/jpeg', 'image/png', 'image/webp']
const MAXIMO_MB = 4
const ANCHO_MINIMO = 960
const ALTO_MINIMO = 600

export const AYUDA_FOTO_ENCABEZADO =`Horizontal, JPG, PNG o WebP, de hasta ${MAXIMO_MB} MB y al menos ${ANCHO_MINIMO} × ${ALTO_MINIMO} píxeles. Se recorta a lo ancho, así que lo importante debe ir al centro.`

/** Revisa la foto al elegirla, para no esperar a la respuesta del servidor. */
export async function problemaDeFotoEncabezado(archivo: File, url: string) {
  if (!TIPOS.includes(archivo.type)) return 'Usa una imagen JPG, PNG o WebP.'
  if (archivo.size > MAXIMO_MB * 1024 * 1024) return `La foto no debe pesar más de ${MAXIMO_MB} MB.`

  try {
    const imagen = new Image()
    imagen.src = url
    await imagen.decode()
    if (imagen.naturalWidth < ANCHO_MINIMO || imagen.naturalHeight < ALTO_MINIMO) {
      return `La foto mide ${imagen.naturalWidth} × ${imagen.naturalHeight} px; debe medir al menos ${ANCHO_MINIMO} × ${ALTO_MINIMO}.`
    }
    return null
  } catch {
    return 'No se pudo leer la imagen. Prueba con otra.'
  }
}
