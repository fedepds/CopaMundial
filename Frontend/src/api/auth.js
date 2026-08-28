import { apiFetch } from './http'

const API = "http://localhost:8000";

export function logout() {
  clearSession()
  window.location.href = `${API}/logout`
}

export function getToken() {
  return localStorage.getItem('token')
}

export function getUser() {
  return JSON.parse(localStorage.getItem('user') || 'null')
}

export function saveSession(token, user) {
  localStorage.setItem('token', token)
  localStorage.setItem('user', JSON.stringify(user))
}

export function clearSession() {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
}

export async function getTiposDocumento() {
  const res = await apiFetch(`${API}/auth/tipos-documento`)
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Error al obtener tipos de documento')
  return data
}

export async function completarPerfil(formData) {
  const res = await apiFetch(`${API}/auth/perfil`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${getToken()}`,
    },
    body: JSON.stringify(formData),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Error al guardar el perfil')
  return data
}

export async function getPerfil() {
  const res = await apiFetch(`${API}/auth/perfil`, {
    headers: { 'Authorization': `Bearer ${getToken()}` },
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Error al cargar el perfil')
  return data
}

export async function verificarIdentidad() {
  const res = await apiFetch(`${API}/auth/verificar-identidad`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${getToken()}` },
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Error al verificar la identidad')
  return data
}

export async function getTelefonos() {
  const res = await apiFetch(`${API}/auth/telefono`, {
    headers: { 'Authorization': `Bearer ${getToken()}` },
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Error al cargar los teléfonos')
  return data
}

// Reemplaza la lista completa de teléfonos. Devuelve el perfil actualizado.
export async function actualizarTelefonos(telefonos) {
  const res = await apiFetch(`${API}/auth/telefono`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${getToken()}`,
    },
    body: JSON.stringify({ telefonos }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Error al guardar el teléfono')
  return data
}

// Borra un teléfono puntual. Devuelve la lista de teléfonos restante.
export async function eliminarTelefono(telefono) {
  const res = await apiFetch(`${API}/auth/telefono`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${getToken()}`,
    },
    body: JSON.stringify({ telefono }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Error al eliminar el teléfono')
  return data
}
