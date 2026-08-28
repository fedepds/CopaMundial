// Chequeo mínimo del schema de perfil. Sin framework: `node src/validation.check.mjs`.
// Existe porque el regex de nombres es un portón: /completar-perfil es obligatorio
// y un nombre rechazado deja al usuario trabado sin poder entrar a ninguna página.
import assert from 'node:assert/strict'
import { perfilSchema } from './validation.js'

const base = {
  nombre: 'Ana',
  apellido: 'Pérez',
  pais: 'Uruguay',
  localidad: 'Montevideo',
  calle: 'Rivera',
  numeroDireccion: '1234',
  codigoPostal: '11300',
  tipoDocumento: '1',
  numeroDocumento: '48123456',
  telefonos: ['099123456'],
}

const acepta = ['Jean-Pierre', "O'Brien", 'N’Golo', 'Ødegaard', 'Şahin', 'Núñez', 'José María', '李']
for (const nombre of acepta) {
  assert.ok(perfilSchema.safeParse({ ...base, nombre }).success, `debería aceptar ${nombre}`)
}

const rechaza = ['', '   ', '123', 'a@b.com', '<script>']
for (const nombre of rechaza) {
  assert.ok(!perfilSchema.safeParse({ ...base, nombre }).success, `debería rechazar ${JSON.stringify(nombre)}`)
}

// Capacidad/documento vacíos no pueden colarse como 0.
assert.ok(!perfilSchema.safeParse({ ...base, numeroDireccion: '' }).success, 'numeroDireccion vacío es inválido')
assert.ok(!perfilSchema.safeParse({ ...base, telefonos: [] }).success, 'hace falta al menos un teléfono')

console.log('validation.check.mjs: ok')
