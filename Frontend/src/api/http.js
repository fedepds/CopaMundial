// fetch() sólo rechaza cuando el pedido nunca llegó: sin red, backend caído, DNS, CORS.
// Un 4xx/5xx resuelve normal y lo sigue manejando el handleResponse de cada módulo.
// Sin esto el usuario leía el "Failed to fetch" del browser, en inglés, en una UI en español.
export async function apiFetch(url, opciones) {
  try {
    return await fetch(url, opciones)
  } catch {
    throw new Error('No pudimos conectar con el servidor. Revisá tu conexión e intentá de nuevo.')
  }
}
