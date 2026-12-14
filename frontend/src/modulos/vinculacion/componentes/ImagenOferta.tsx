/**
 * El logo o la foto de una oferta, en una franja horizontal. Se ve entera, sin recortarse, sobre la misma imagen
 * ampliada y difuminada: una foto llena la franja y un logo queda sobre su propio color. El fondo es blanco para que
 * un logo con transparencia se lea también en el modo noche. Es decorativa: el nombre de la empresa está escrito.
 */
export function ImagenOferta({ src, className = '' }: { src: string; className?: string }) {
  return (
    <div className={`relative aspect-[2/1] overflow-hidden bg-white ${className}`}>
      <img src={src} alt="" decoding="async" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-70 blur-2xl" />
      <img src={src} alt="" decoding="async" className="relative h-full w-full object-contain" />
    </div>
  )
}
