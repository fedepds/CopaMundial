// Estado del dominio -> clase de estilo. Las clases (.estado-pendiente y
// compañía) las define src/index.css; el mapeo vive acá para que haya una sola
// fuente.
//
// Estaba copiado en MisCompras y MisTransferencias, y las dos copias ya habían
// divergido: una conocía Confirmada y la otra Aceptada/Rechazada. Los valores
// vienen de ../DataBase/seed.sql y no se solapan entre compras y transferencias,
// así que una sola función cubre las dos.
const CLASES = {
  Pendiente: 'estado-pendiente',
  Confirmada: 'estado-confirmada',
  Aceptada: 'estado-confirmada',
  Rechazada: 'estado-rechazada',
  Cancelada: 'estado-cancelada',
}

export const claseEstado = (estado) => CLASES[estado] ?? ''
