/** Igual que la regla de la imagen en el Request de afiches (backend): si cambia allá, cambia aquí. */
const TIPOS = ['image/jpeg', 'image/png', 'image/webp']
const MAXIMO_MB = 5
const ANCHO_MINIMO = 400

export const TIPOS_AFICHE = TIPOS.join(',')

export const AYUDA_AFICHE = `JPG, PNG o WebP, de hasta ${MAXIMO_MB} MB y al menos ${ANCHO_MINIMO} px de ancho. Mejor vertical: la página los muestra en miniaturas de 4:5 y, al abrirlos, completos.`

/** Revisa la imagen al elegirla, para no esperar a la respuesta del servidor. */
export async function problemaDeAfiche(archivo: File, url: string) {
  if (!TIPOS.includes(archivo.type)) return 'Usa una imagen JPG, PNG o WebP.'
  if (archivo.size > MAXIMO_MB * 1024 * 1024) return `La imagen no debe pesar más de ${MAXIMO_MB} MB.`

  try {
    const imagen = new Image()
    imagen.src = url
    await imagen.decode()
    if (imagen.naturalWidth < ANCHO_MINIMO) {
      return `La imagen mide ${imagen.naturalWidth} px de ancho; debe medir al menos ${ANCHO_MINIMO}.`
    }
    return null
  } catch {
    return 'No se pudo leer la imagen. Prueba con otra.'
  }
}
