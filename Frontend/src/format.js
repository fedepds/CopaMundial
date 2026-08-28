// Formateo compartido: antes estaba repetido a mano en 12 lugares, con criterios distintos.

// Con día de la semana: los partidos se planean por día ("el jueves"), no por número.
export const fechaHora = new Intl.DateTimeFormat('es-UY', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

// Moneda explícita: un "$" pelado en un torneo que se juega en EE.UU., México y
// Canadá no dice cuánto se está por cobrar. El schema no guarda la moneda
// (Sector.precio es DECIMAL(10,2)); USD es una decisión de producto, no un dato.
const montos = new Intl.NumberFormat('es-UY', {
  style: 'currency',
  currency: 'USD',
})

export const plata = (n) => montos.format(Number(n))

// Copia de COMISION_RATE en Backend/constants.py, cuya autoridad es
// DataBase/procedures.sql. Está acá para poder mostrar el total real ANTES de
// cobrar: el backend sólo devuelve tasaComision con la compra ya hecha.
// Si el backend expone la tasa en algún endpoint, borrar esta constante.
export const COMISION_RATE = 0.05

// Desglose de una compra a partir del subtotal. El backend recalcula y manda el
// suyo con la compra hecha; este es el que se le muestra al usuario para decidir.
export const desglosar = (subtotal) => {
  const comision = subtotal * COMISION_RATE
  return { subtotal, comision, total: subtotal + comision }
}

// El backend manda strings tipo "2026-06-11 20:00:00"; Safari no parsea el espacio.
export const formatearFecha = (valor) => {
  if (!valor) return ''
  const d = new Date(typeof valor === 'string' ? valor.replace(' ', 'T') : valor)
  return isNaN(d) ? String(valor) : fechaHora.format(d)
}
