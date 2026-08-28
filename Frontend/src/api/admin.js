import { getToken } from './auth'
import { apiFetch } from './http'

const API = "http://localhost:8000";

function authHeaders(extra = {}) {
  return { Authorization: `Bearer ${getToken()}`, ...extra }
}

async function handleResponse(res) {
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Error del servidor')
  return data
}

export async function fetchEstadios() {
  const res = await apiFetch(`${API}/admin/estadios`, {
    headers: authHeaders(),
  })
  return handleResponse(res)
}

export async function fetchSectores(idEstadio) {
  const res = await apiFetch(`${API}/admin/estadios/${idEstadio}/sectores`, {
    headers: authHeaders(),
  })
  return handleResponse(res)
}

export async function updateSectorCapacidad(idEstadio, idSector, capacidadMaxima) {
  const res = await apiFetch(`${API}/admin/estadios/${idEstadio}/sectores/${idSector}`, {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ capacidadMaxima }),
  })
  return handleResponse(res)
}

export async function fetchEquipos() {
  const res = await apiFetch(`${API}/admin/equipos`, {
    headers: authHeaders(),
  })
  return handleResponse(res)
}

export async function fetchPartidosAdmin() {
  const res = await apiFetch(`${API}/admin/partidos`, {
    headers: authHeaders(),
  })
  return handleResponse(res)
}

export async function fetchPartidoDetalle(idPartido) {
  const res = await apiFetch(`${API}/admin/partidos/${idPartido}`, {
    headers: authHeaders(),
  })
  return handleResponse(res)
}

export async function createPartido(data) {
  const res = await apiFetch(`${API}/admin/partidos`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(data),
  })
  return handleResponse(res)
}

export async function updatePartido(idPartido, data) {
  const res = await apiFetch(`${API}/admin/partidos/${idPartido}`, {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(data),
  })
  return handleResponse(res)
}

export async function deletePartido(idPartido) {
  const res = await apiFetch(`${API}/admin/partidos/${idPartido}`, {
    method: 'DELETE',
    headers: authHeaders(),
  })
  return handleResponse(res)
}

export async function fetchMayoresCompradores() {
  const res = await apiFetch(`${API}/estadisticas/mayores-compradores`, {
    headers: authHeaders(),
  })
  return handleResponse(res)
}

export async function fetchEventosMasVendidos() {
  const res = await apiFetch(`${API}/estadisticas/eventos-mas-vendidos`, {
    headers: authHeaders(),
  })
  return handleResponse(res)
}

export async function fetchRecaudacionEventos() {
  const res = await apiFetch(`${API}/estadisticas/recaudacion-eventos`, {
    headers: authHeaders(),
  })
  return handleResponse(res)
}