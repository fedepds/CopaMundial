// Los íconos del nav, dibujados acá y no traídos de una librería: son nueve y
// una dependencia entera para nueve `path` no se paga sola. Todos comparten
// grilla de 24 y trazo 1.75, que es lo que hace que pesen igual entre sí y al
// lado del texto.
//
// El SVG va con aria-hidden: el nombre accesible del link sale de su <span> de
// texto (visible en escritorio, sr-only en teléfono), nunca del ícono.
const PATHS = {
  inicio: ['m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', 'M9 22V12h6v10'],
  compras: [
    'M6 2h12a1 1 0 0 1 1 1v18l-3-2-3 2-3-2-3 2V3a1 1 0 0 1 1-1z',
    'M9 7h6',
    'M9 11h6',
    'M9 15h3',
  ],
  entradas: [
    'M2 9a3 3 0 0 0 0 6v3a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-3a3 3 0 0 1 0-6V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2z',
    'M13 5v2',
    'M13 11v2',
    'M13 17v2',
  ],
  transferencias: ['m8 3-4 4 4 4', 'M4 7h16', 'm16 21 4-4-4-4', 'M20 17H4'],
  perfil: [
    'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2',
    'M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  ],
  panel: ['M3 3h7v9H3z', 'M14 3h7v5h-7z', 'M14 12h7v9h-7z', 'M3 16h7v5H3z'],
  estadisticas: ['M3 21h18', 'M7 21v-9', 'M12 21V4', 'M17 21v-6'],
  // Las cuatro esquinas de un visor más la línea de barrido: es el gesto que
  // hace el funcionario en el molinete, no un QR dibujado.
  validar: [
    'M4 8V6a2 2 0 0 1 2-2h2',
    'M16 4h2a2 2 0 0 1 2 2v2',
    'M20 16v2a2 2 0 0 1-2 2h-2',
    'M8 20H6a2 2 0 0 1-2-2v-2',
    'M4 12h16',
  ],
  salir: ['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4', 'm16 17 5-5-5-5', 'M21 12H9'],
}

export default function Icono({ name }) {
  const paths = PATHS[name]
  if (!paths) return null

  return (
    <svg
      className="icono"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}
