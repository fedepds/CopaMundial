import { z } from 'zod'

const requerido = (msg) => z.string().trim().min(1, msg)
// \p{L} + \p{M} en vez de una clase sólo española: el mundial es de 48 países y
// la clase vieja rechazaba Jean-Pierre, O'Brien, N'Golo, Ødegaard y Şahin,
// dejándolos trabados para siempre en /completar-perfil.
const nombres = (msg) => z.string().trim().regex(/^[\p{L}\p{M}\s'’-]+$/u, msg)
const contacto = (msg) => z.string().trim().regex(/^[0-9+\s()-]+$/, msg)
const postalCode = (msg) => z.string().trim().regex(/^[0-9]{4,5}$/, msg)

// Campos compartidos entre registro y completar perfil.
// .trim() + coerce => los datos llegan limpios al back.
export const perfilSchema = z.object({
  nombre: nombres('Ingresá tu nombre'),
  apellido: nombres('Ingresá tu apellido'),
  pais: requerido('Seleccioná un país'),
  localidad: requerido('Ingresá la localidad'),
  calle: requerido('Ingresá la calle'),
  numeroDireccion: z.coerce.number({ message: 'Número inválido' }).int().positive('Número inválido'),
  codigoPostal: postalCode('Ingresá un código postal válido'),
  tipoDocumento: z.coerce.number({ message: 'Seleccioná el tipo de documento' }).int().positive('Seleccioná el tipo de documento'),
  numeroDocumento: requerido('Ingresá tu documento'),
  telefonos: z.array(contacto('Teléfono inválido')).min(1, 'Ingresá al menos un teléfono'),
})



export const emailSchema = z.string().trim().pipe(z.email('Email inválido'))

export const telefonoSchema = contacto('Teléfono inválido')

// { campo: primer mensaje de error }
export function fieldErrors(error) {
  const out = {}
  for (const issue of error.issues) {
    const k = issue.path[0]
    if (k === 'telefonos' && issue.path.length > 1) {
      out.telefonos = out.telefonos || []
      const i = issue.path[1]
      if (!out.telefonos[i]) out.telefonos[i] = issue.message
      continue
    }
    if (k && !out[k]) out[k] = issue.message
  }
  return out
}
