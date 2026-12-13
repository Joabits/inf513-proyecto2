import { Link } from 'react-router'
import { Boton } from '@/compartido/ui/Boton'
import { MensajeError } from '@/compartido/ui/EstadoCarga'
import { IconoFlecha, IconoVerificado } from '@/compartido/ui/Iconos'
import { AlianzasInicio } from '../componentes/AlianzasInicio'
import { AvisoAdmision } from '../componentes/AvisoAdmision'
import { BannerInicio } from '../componentes/BannerInicio'
import { CarruselAccesos } from '../componentes/CarruselAccesos'
import { CifraAnimada } from '../componentes/CifraAnimada'
import { EsqueletoInicio } from '../componentes/EsqueletoInicio'
import { GaleriaInicio } from '../componentes/GaleriaInicio'
import { InvitacionInicio } from '../componentes/InvitacionInicio'
import { MensajeDirector } from '../componentes/MensajeDirector'
import { NovedadesInicio } from '../componentes/NovedadesInicio'
import { VideoInicio } from '../componentes/VideoInicio'
import { useInicio } from '../useInicio'

const BOTON = 'inline-flex items-center justify-center gap-2 rounded-tema px-6 py-3 font-semibold transition-colors'

export function Inicio() {
  const { data, isPending, isError, refetch } = useInicio()

  if (isPending) return <EsqueletoInicio />

  if (isError) {
    return (
      <div className="mx-auto max-w-xl space-y-4 py-16 text-center">
        <MensajeError texto="No se pudo cargar la portada." />
        <Boton variante="borde" onClick={() => refetch()}>
          Reintentar
        </Boton>
      </div>
    )
  }

  const { portada, banners, cifras, accesos, secciones } = data
  const avisosAdmision = secciones?.admision ?? []

  return (
    <>
      <title>Administración de Empresas | FCEE - UAGRM</title>

      {banners.length > 0 && <BannerInicio banners={banners} />}

      {portada && (
        // Sobre el fondo del modo (blanco de día, azul oscuro de noche). Con banner, este va arriba y pegado a la cabecera;
        // sin banner, la franja sube con -mt hasta la cabecera
        <section
          aria-labelledby="titulo-portada"
          className={`relative pb-10 md:pb-20 ${banners.length > 0 ? '' : '-mt-8 pt-10 md:-mt-12 md:pt-16'}`}
        >

          <div className={`relative grid items-center gap-10 lg:gap-16 ${cifras.length > 0 ? 'lg:grid-cols-[1.25fr_1fr]' : ''}`}>
            <div>
              {portada.distintivo && (
                <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-borde bg-fondo px-3.5 py-1.5 text-sm font-semibold text-titulo">
                  <IconoVerificado width={16} height={16} aria-hidden="true" className="text-acento" />
                  {portada.distintivo}
                </p>
              )}
              <h1 id="titulo-portada" className="text-4xl leading-tight text-titulo sm:text-5xl lg:text-6xl">
                {portada.titulo}
              </h1>
              <span aria-hidden="true" className="mt-6 block h-1 w-16 rounded-full bg-primario" />
              <p className="mt-6 max-w-xl text-base leading-relaxed text-texto-suave sm:text-lg">{portada.presentacion}</p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link to="/malla-curricular" className={`${BOTON} bg-primario text-sobre-primario hover:bg-marino`}>
                  Ver malla curricular <IconoFlecha width={18} height={18} aria-hidden="true" />
                </Link>
                <Link to="/contacto" className={`${BOTON} border border-borde bg-fondo text-titulo hover:border-primario hover:text-acento`}>
                  Contacto
                </Link>
              </div>
            </div>

            {cifras.length > 0 && (
              <dl className="grid grid-cols-2 gap-3 sm:gap-4 [&>div:last-child:nth-child(odd)]:col-span-2">
                {cifras.map((cifra) => (
                  <div key={cifra.etiqueta} className="flex flex-col-reverse rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave sm:p-7">
                    <dt className="mt-1 text-sm text-texto-suave">{cifra.etiqueta}</dt>
                    <dd className="font-titulos text-3xl font-extrabold tabular-nums text-titulo sm:text-4xl">
                      <CifraAnimada valor={cifra.valor} />
                    </dd>
                    <span aria-hidden="true" className="mb-4 block h-1 w-8 rounded-full bg-primario" />
                  </div>
                ))}
              </dl>
            )}
          </div>
        </section>
      )}

      {/* Debajo de la presentación, que ya deja su espacio; sin presentación, se separa del banner. CUP y PSA pueden ir juntos */}
      {avisosAdmision.length > 0 && (
        <div className={`space-y-4 ${portada ? '' : 'mt-8 md:mt-12'}`}>
          {avisosAdmision.map((admision) => (
            <AvisoAdmision key={admision.modalidad} admision={admision} />
          ))}
        </div>
      )}

      <NovedadesInicio noticias={secciones?.noticias ?? []} eventos={secciones?.eventos ?? []} />

      {portada && <MensajeDirector portada={portada} />}

      <VideoInicio />

      {accesos.length > 0 && (
        <section aria-labelledby="explora" className="mt-12 md:mt-20">
          <h2 id="explora" className="text-3xl text-titulo">
            Explora la Carrera
          </h2>
          <CarruselAccesos accesos={accesos} />
        </section>
      )}

      <GaleriaInicio fotos={secciones?.galeria ?? []} />

      <AlianzasInicio alianzas={secciones?.alianzas ?? []} />

      <InvitacionInicio />
    </>
  )
}
