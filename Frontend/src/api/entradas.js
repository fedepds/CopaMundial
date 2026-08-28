import { getToken } from './auth'
import { apiFetch } from './http'

const API = "http://localhost:8000";

function authHeaders(json = false) {
  const headers = { Authorization: `Bearer ${getToken()}` }
  if (json) headers['Content-Type'] = 'application/json'
  return headers
}

// Lee el body de la respuesta y lanza el `error` del backend en 400/403.
async function handleResponse(res, fallback) {
  let data
  try {
    data = await res.json()
  } catch {
    if (!res.ok) throw new Error(fallback)
    return null
  }

  if (!res.ok) {
    if (res.status === 403) {
      throw new Error(data?.error || 'No tenés permiso para esta acción')
    }
    throw new Error(data?.error || fallback)
  }

  return data
}

export async function fetchEntradas() {
  const res = await apiFetch(`${API}/entradas/`, { headers: authHeaders() })
  return handleResponse(res, 'Error al cargar entradas')
}

export async function fetchQrEntrada(idEntrada) {
  const res = await apiFetch(`${API}/entradas/${idEntrada}/qr`, { headers: authHeaders() })
  return handleResponse(res, 'Error al generar el QR')
}

export async function fetchCompras() {
  const res = await apiFetch(`${API}/entradas/compras`, { headers: authHeaders() })
  return handleResponse(res, 'Error al cargar compras')
}

export async function fetchTransferencias() {
  const res = await apiFetch(`${API}/entradas/transferencias`, { headers: authHeaders() })
  return handleResponse(res, 'Error al cargar transferencias')
}

// Solicitudes de transferencia recibidas pendientes de decisión.
export async function fetchTransferenciasPendientes() {
  const res = await apiFetch(`${API}/entradas/transferencias/pendientes`, {
    headers: authHeaders(),
  })
  return handleResponse(res, 'Error al cargar transferencias pendientes')
}

// Crea una solicitud de transferencia (pendiente). No cambia el dueño todavía.
export async function transferirEntrada(idEntrada, mailReceptor) {
  const res = await apiFetch(`${API}/entradas/transferir`, {
    method: 'POST',
    headers: authHeaders(true),
    body: JSON.stringify({ idEntrada, mailReceptor }),
  })
  return handleResponse(res, 'Error al transferir entrada')
}

// El receptor acepta: la entrada pasa a ser suya.
export async function aceptarTransferencia(idTransferencia) {
  const res = await apiFetch(`${API}/entradas/transferencias/${idTransferencia}/aceptar`, {
    method: 'POST',
    headers: authHeaders(),
  })
  return handleResponse(res, 'Error al aceptar la transferencia')
}

// El receptor rechaza: el dueño no cambia.
export async function rechazarTransferencia(idTransferencia) {
  const res = await apiFetch(`${API}/entradas/transferencias/${idTransferencia}/rechazar`, {
    method: 'POST',
    headers: authHeaders(),
  })
  return handleResponse(res, 'Error al rechazar la transferencia')
}

// El emisor la cancela: el dueño no cambia
export async function cancelarTransferencia(idTransferencia) {
  const res = await apiFetch(
    `${API}/entradas/transferencias/${idTransferencia}/cancelar`,
    {
      method: 'POST',
      headers: authHeaders(),
    }
  )

  return handleResponse(res, 'Error al cancelar la transferencia')
}

// Compra 1..5 entradas. El pago se procesa dentro de la transacción:
// la compra vuelve ya en estado "Paga" con su desglose de comisión.
export async function comprarEntradas(idPartido, sectoresIds) {
  const res = await apiFetch(`${API}/entradas/comprar`, {
    method: 'POST',
    headers: authHeaders(true),
    body: JSON.stringify({ id_partido: idPartido, sectores_ids: sectoresIds }),
  })
  return handleResponse(res, 'Error al realizar la compra')
}

// Deshace una compra confirmada: las entradas vuelven al stock y la compra queda
// "Cancelada". El backend rechaza la cancelación si alguna entrada ya se consumió,
// se transfirió o tiene una transferencia pendiente.
export async function cancelarCompra(idCompra) {
  const res = await apiFetch(`${API}/entradas/compras/${idCompra}/cancelar`, {
    method: 'POST',
    headers: authHeaders(),
  })
  return handleResponse(res, 'Error al cancelar la compra')
}
