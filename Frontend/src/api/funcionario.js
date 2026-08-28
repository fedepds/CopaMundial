import { getToken } from './auth'
import { apiFetch } from './http'

const API = "http://localhost:8000";

export async function validarEntrada(qr) {
  const res = await apiFetch(`${API}/entradas/validar`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`
    },
    body: JSON.stringify({
      qr
    })
  })

  const data = await res.json()

  if (!res.ok) {
    throw new Error(data.error || 'Error al validar entrada')
  }

  return data
}