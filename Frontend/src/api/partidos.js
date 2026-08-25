const API = "http://localhost:8000";

export async function fetchPartidos() {
  const res = await fetch(`${API}/partidos/`)
  if (!res.ok) throw new Error('Error al cargar partidos')
  return res.json()
}

export async function fetchPartido(id) {
  const res = await fetch(`${API}/partidos/${id}`)
  if (!res.ok) throw new Error('Error al cargar el partido')
  return res.json()
}
