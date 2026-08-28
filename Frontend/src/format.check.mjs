// Chequeo del formateo de plata y del desglose de comisión.
// Sin framework: `node src/format.check.mjs`.
//
// La razón de existir es la última assert: COMISION_RATE está duplicada acá y en
// Backend/constants.py, y esta copia decide el número que el usuario ve ANTES de
// pagar. Si las dos divergen, el diálogo de compra cotiza mal. Esto lo detecta.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { plata, desglosar, formatearFecha, COMISION_RATE } from './format.js'

// Intl separa el símbolo con espacio duro (U+00A0); se normaliza para poder
// escribir el esperado con un espacio común.
const norm = (s) => s.replace(/\u00A0/g, ' ')

// Moneda explícita: un "$" pelado no dice qué se cobra.
assert.equal(norm(plata(1500)), 'US$ 1.500,00')
assert.equal(norm(plata('4200.5')), 'US$ 4.200,50')
assert.equal(norm(plata(0)), 'US$ 0,00')

// El total que se muestra en el diálogo es subtotal + comisión, sin redondeos raros.
const d = desglosar(4000)
assert.equal(d.subtotal, 4000)
assert.equal(d.comision, 200)
assert.equal(d.total, 4200)
assert.equal(norm(plata(d.total)), 'US$ 4.200,00')

// Los partidos se planean por día de la semana.
const fecha = formatearFecha('2026-06-11 20:00:00')
assert.match(fecha, /^jue/, `esperaba día de la semana, salió "${fecha}"`)
assert.match(fecha, /20:00/, `esperaba hora en 24h, salió "${fecha}"`)
assert.equal(formatearFecha(null), '')
assert.equal(formatearFecha('no es fecha'), 'no es fecha')

// La copia del backend manda: si cambia allá y no acá, el precio cotizado miente.
const constantes = readFileSync(new URL('../../Backend/constants.py', import.meta.url), 'utf8')
const enBackend = Number(constantes.match(/^COMISION_RATE\s*=\s*([\d.]+)/m)?.[1])
assert.equal(
  COMISION_RATE,
  enBackend,
  `COMISION_RATE quedó desincronizada: front ${COMISION_RATE} vs Backend/constants.py ${enBackend}`,
)

console.log('format.check.mjs: ok')
