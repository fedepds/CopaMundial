// Equipo.nombre -> código de bandera (ISO 3166-1 alpha-2, más las naciones
// británicas que compiten por separado y tienen su propio código en flag-icons).
//
// Las claves son los nombres tal cual los siembra ../DataBase/seed.sql, sin
// tildes y con "Espania" y "Japon" escritos así. El normalizador de abajo
// además acepta la versión acentuada por si el seed se corrige alguna vez.
const BANDERAS = {
  'alemania': 'de',
  'arabia saudita': 'sa',
  'argelia': 'dz',
  'argentina': 'ar',
  'australia': 'au',
  'austria': 'at',
  'belgica': 'be',
  'brasil': 'br',
  'camerun': 'cm',
  'canada': 'ca',
  'colombia': 'co',
  'corea del sur': 'kr',
  'costa de marfil': 'ci',
  'costa rica': 'cr',
  'croacia': 'hr',
  'dinamarca': 'dk',
  'ecuador': 'ec',
  'egipto': 'eg',
  'escocia': 'gb-sct',
  'espania': 'es',
  'espana': 'es',
  'estados unidos': 'us',
  'francia': 'fr',
  'gales': 'gb-wls',
  'ghana': 'gh',
  'inglaterra': 'gb-eng',
  'iran': 'ir',
  'italia': 'it',
  'jamaica': 'jm',
  'japon': 'jp',
  'marruecos': 'ma',
  'mexico': 'mx',
  'nigeria': 'ng',
  'noruega': 'no',
  'nueva zelanda': 'nz',
  'paises bajos': 'nl',
  'panama': 'pa',
  'paraguay': 'py',
  'polonia': 'pl',
  'portugal': 'pt',
  'qatar': 'qa',
  'senegal': 'sn',
  'serbia': 'rs',
  'sudafrica': 'za',
  'suiza': 'ch',
  'tunez': 'tn',
  'turquia': 'tr',
  'uruguay': 'uy',
  'uzbekistan': 'uz',
}

// Saca tildes y normaliza espacios, así "España" y "Japón" caen en la misma clave.
const normalizar = (nombre) =>
  String(nombre ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')

// Devuelve el código o null: un equipo sin bandera conocida se rendea sin ella,
// nunca con una imagen rota.
export const codigoBandera = (nombre) => BANDERAS[normalizar(nombre)] ?? null
