/** Igual que FotoGraduadoRequest (backend): si cambia allá, cambia aquí. */
const TIPOS = ['image/jpeg', 'image/png', 'image/webp']
const MAXIMO_MB = 4
const MINIMO_PX = 300

export const AYUDA_FOTO = `JPG, PNG o WebP, de hasta ${MAXIMO_MB} MB y al menos ${MINIMO_PX} × ${MINIMO_PX} píxeles. Mejor una foto de frente, con el rostro centrado.`

/** Revisa la foto al elegirla, para no esperar a la respuesta del servidor. */
export async function problemaDeFoto(archivo: File) {
  if (!TIPOS.includes(archivo.type)) return 'Use una imagen JPG, PNG o WebP.'
  if (archivo.size > MAXIMO_MB * 1024 * 1024) return `La fotografía no debe pesar más de ${MAXIMO_MB} MB.`

  const url = URL.createObjectURL(archivo)
  try {
    const imagen = new Image()
    imagen.src = url
    await imagen.decode()
    if (imagen.naturalWidth < MINIMO_PX || imagen.naturalHeight < MINIMO_PX) {
      return `La fotografía mide ${imagen.naturalWidth} × ${imagen.naturalHeight} px; debe medir al menos ${MINIMO_PX} × ${MINIMO_PX}.`
    }
    return null
  } catch {
    return 'No se pudo leer la imagen. Pruebe con otra.'
  } finally {
    URL.revokeObjectURL(url)
  }
}
