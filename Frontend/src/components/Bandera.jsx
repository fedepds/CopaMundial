import { codigoBandera } from '../data/equipos'

// alt="" a propósito: el nombre del país va escrito al lado, así que la bandera
// es decorativa y anunciarla dos veces sería ruido para un lector de pantalla.
// Un equipo sin código conocido no rendea nada, nunca una imagen rota.
export default function Bandera({ pais }) {
  const iso = codigoBandera(pais)
  if (!iso) return null

  return (
    <img
      className="bandera"
      src={`/flags/${iso}.svg`}
      alt=""
      width="32"
      height="24"
      loading="lazy"
      decoding="async"
    />
  )
}
