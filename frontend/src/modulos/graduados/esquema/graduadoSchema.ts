import { z } from 'zod'
import { clave } from '@/compartido/validacion/clave'
import { esModalidad } from '../modalidades'

/*
 * Datos de un graduado. Las mismas reglas que app/Modulos/Graduados/Request.php (panel y Mis datos) y
 * SolicitudCuentaRequest.php (solicitud de cuenta): si cambian allá, cambian aquí.
 */

/** «I-2019» o «II-2024»: el semestre (I o II), un guion y el año. */
const GESTION = /^(I|II)-(19[6-9]\d|20\d{2})$/

/**
 * Como el servidor (Gestion::normalizar): en mayúsculas, sin espacios y con «1-2018» / «2-2018» leídos como «I-2018» /
 * «II-2018». Los mensajes por omisión son los del panel (Request.php); la solicitud del portal pasa los suyos.
 */
export const gestion = (
  cual: 'ingreso' | 'egreso',
  mensajes = {
    obligatoria: `La gestión de ${cual} es obligatoria.`,
    formato: `Escribe la gestión de ${cual} como I-2019 o II-2024: el semestre (I o II), un guion y el año.`,
  },
) =>
  z
    .string()
    .trim()
    .min(1, mensajes.obligatoria)
    .toUpperCase()
    .overwrite((valor) => valor.replace(/\s+/g, '').replace(/^1-/, 'I-').replace(/^2-/, 'II-'))
    .regex(GESTION, mensajes.formato)

const FORMATO_CORREO = z.email()

/**
 * Un correo con formato válido: el mismo control que la solicitud de cuenta (.email() de zod), más estricto que la
 * regla «email» del servidor, así lo que pasa aquí también pasa allá (sin puntos seguidos ni un punto al final).
 */
export const esCorreo = (valor: string) => FORMATO_CORREO.safeParse(valor).success

/** Año y semestre en un solo número, para comparar dos gestiones; null si no tiene el formato. */
function ordenDe(valor: string) {
  const partes = GESTION.exec(valor)
  return partes ? Number(partes[2]) * 2 + (partes[1] === 'II' ? 1 : 0) : null
}

/** El egreso no puede ser anterior al ingreso (el servidor compara igual). Va en el superRefine de cada esquema. */
export function revisarGestiones(datos: { gestion_ingreso: string; gestion_egreso: string }, contexto: z.RefinementCtx) {
  const ingreso = ordenDe(datos.gestion_ingreso)
  const egreso = ordenDe(datos.gestion_egreso)
  if (ingreso !== null && egreso !== null && egreso < ingreso) {
    contexto.addIssue({ code: 'custom', path: ['gestion_egreso'], message: 'La gestión de egreso no puede ser anterior a la de ingreso.' })
  }
}

export const graduadoSchema = z.object({
  nombre_completo: z
    .string()
    .trim()
    .overwrite((valor) => valor.replace(/\s+/g, ' '))
    .min(1, 'El nombre completo es obligatorio.')
    .min(3, 'El nombre completo debe tener al menos 3 caracteres.')
    .max(255, 'El nombre completo no debe superar los 255 caracteres.'),
  ci: z
    .string()
    .trim()
    .min(1, 'El CI es obligatorio.')
    .max(20, 'El CI no debe superar los 20 caracteres.'),
  correo: z
    .string()
    .trim()
    .toLowerCase()
    .max(255, 'El correo electrónico no debe superar los 255 caracteres.')
    .refine((val) => val === '' || esCorreo(val), { message: 'El correo electrónico debe tener un formato válido.' })
    .optional(),
  telefono: z
    .string()
    .trim()
    .max(20, 'El teléfono no debe superar los 20 caracteres.')
    .optional(),
  gestion_ingreso: gestion('ingreso'),
  gestion_egreso: gestion('egreso'),
  modalidad: z
    .string()
    .min(1, 'Elige la modalidad de graduación.')
    // «: boolean» para que el tipo siga siendo string: el formulario empieza vacío
    .refine((valor): boolean => valor === '' || esModalidad(valor), { message: 'Elige una modalidad de la lista.' }),
  titulo_tema: z
    .string()
    .trim()
    .max(500, 'El título o tema no debe superar los 500 caracteres.')
    .optional(),
})

export type GraduadoFormValores = z.infer<typeof graduadoSchema>

/**
 * CU-18 en el panel: los datos del graduado y, opcionalmente, su cuenta para ingresar al portal. Igual que
 * GuardarGraduadoRequest: con «crear_cuenta» el correo pasa a ser obligatorio (con él ingresa) y se pide la contraseña;
 * con «cambiar_clave» (al editar a quien ya tiene cuenta) solo la contraseña. Sin ninguno, la contraseña no se envía.
 * La foto se revisa aparte, al elegirla (foto.ts).
 */
export const graduadoPanelSchema = graduadoSchema
  .extend({
    crear_cuenta: z.boolean(),
    cambiar_clave: z.boolean(),
    password: z.string(),
    password_confirmation: z.string(),
  })
  .superRefine((datos, contexto) => {
    revisarGestiones(datos, contexto)

    const falta = (campo: 'correo' | 'password' | 'password_confirmation', mensaje: string) =>
      contexto.addIssue({ code: 'custom', path: [campo], message: mensaje })

    if (datos.crear_cuenta && !datos.correo) falta('correo', 'Escribe el correo del graduado: con él ingresará al portal.')
    if (!datos.crear_cuenta && !datos.cambiar_clave) return

    if (!datos.password) {
      falta('password', 'Escribe una contraseña para la cuenta del graduado.')
    } else {
      const revision = clave.safeParse(datos.password)
      if (!revision.success) falta('password', revision.error.issues[0].message)
    }
    if (!datos.password_confirmation) falta('password_confirmation', 'Repite la contraseña.')
    else if (datos.password !== datos.password_confirmation) falta('password_confirmation', 'Las contraseñas no coinciden.')
  })

export type GraduadoPanelValores = z.infer<typeof graduadoPanelSchema>

const opcional = (maximo: number) => z.string().trim().max(maximo, `Usa como máximo ${maximo} caracteres.`)

/**
 * CU-10 «Mis datos de graduado»: los datos académicos y el seguimiento a titulados (Programa ALUMNI CAE).
 * Las mismas reglas que app/Modulos/Graduados/MiGraduadoRequest.php. «participa» queda vacío mientras el graduado no
 * responda; si no participa, lo demás no se valida y el servidor borra esas respuestas.
 */
export const misDatosSchema = graduadoSchema
  .extend({
    participa: z.enum(['', 'si', 'no']),
    situacion_laboral: z.string(),
    empresa: opcional(150),
    cargo: opcional(150),
    sector: z.string(),
    area_desempeno: z.string(),
    ciudad: opcional(120),
    formacion_continua: opcional(1000),
    temas_actualizacion: z.array(z.string()),
    interes_asociacion: z.boolean(),
  })
  .superRefine((datos, contexto) => {
    revisarGestiones(datos, contexto)
    if (datos.participa !== 'si') return

    const falta = (campo: keyof typeof datos, mensaje: string) => contexto.addIssue({ code: 'custom', path: [campo], message: mensaje })
    if (!datos.situacion_laboral) falta('situacion_laboral', 'Elige a qué te dedicas actualmente.')
    if (datos.situacion_laboral === 'dependiente') {
      if (!datos.empresa) falta('empresa', 'Escribe la empresa o institución donde trabajas.')
      if (!datos.sector) falta('sector', 'Elige el sector de la empresa o institución.')
    }
    if ((datos.situacion_laboral === 'dependiente' || datos.situacion_laboral === 'independiente') && !datos.area_desempeno) {
      falta('area_desempeno', 'Elige el área en la que trabajas.')
    }
  })

export type MisDatosValores = z.infer<typeof misDatosSchema>
