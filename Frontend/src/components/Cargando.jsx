// El mismo <p aria-live="polite">Cargando…</p> estaba escrito a mano 10 veces
// en 8 páginas. Acá vive una sola vez, así el día que haya skeletons se cambian
// en un archivo y no en ocho.
export default function Cargando({ texto = 'Cargando…' }) {
  return <p className="cargando" aria-live="polite">{texto}</p>
}
