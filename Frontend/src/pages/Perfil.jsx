import { useCallback, useEffect, useState } from 'react'
import { getPerfil, verificarIdentidad, actualizarTelefonos, eliminarTelefono } from '../api/auth'
import { telefonoSchema } from '../validation'
import ConfirmDialog from '../components/ConfirmDialog'
import ErrorBanner from '../components/ErrorBanner'
import './Perfil.css'
import Cargando from '../components/Cargando'

export default function Perfil() {
  const [perfil, setPerfil] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [verificando, setVerificando] = useState(false)
  const [nuevoTelefono, setNuevoTelefono] = useState('')
  const [telError, setTelError] = useState('')
  const [guardandoTelefono, setGuardandoTelefono] = useState(false)
  const [telAEliminar, setTelAEliminar] = useState(null)
  const [eliminandoTel, setEliminandoTel] = useState(null)

  const traer = useCallback(() => (
    getPerfil()
      .then(p => { setPerfil(p); setError('') })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  ), [])

  useEffect(() => { traer() }, [traer])

  // El estado "cargando" se toca sólo acá: dentro del effect, un setState
  // sincrónico dispara renders en cascada (react-hooks/set-state-in-effect).
  function reintentar() {
    setLoading(true)
    setError('')
    traer()
  }

  async function handleVerificar() {
    setError('')
    setSuccess('')
    setVerificando(true)
    try {
      const data = await verificarIdentidad()
      setPerfil(p => ({ ...p, identidadVerificada: true, estadoIdentidad: 'Verificada' }))
      setSuccess(data.mensaje)
    } catch (err) {
      setError(err.message)
    } finally {
      setVerificando(false)
    }
  }

  async function handleAgregarTelefono(e) {
    e.preventDefault()
    setError('')
    setTelError('')
    const result = telefonoSchema.safeParse(nuevoTelefono)
    if (!result.success) {
      setTelError(result.error.issues[0].message)
      return
    }
    setGuardandoTelefono(true)
    try {
      const perfilActualizado = await actualizarTelefonos([...perfil.telefonos, result.data])
      setPerfil(perfilActualizado)
      setNuevoTelefono('')
    } catch (err) {
      setError(err.message)
    } finally {
      setGuardandoTelefono(false)
    }
  }

  // El × quedaba activo durante el pedido: dos toques seguidos mandaban dos DELETE.
  async function handleEliminarTelefono(tel) {
    if (eliminandoTel) return
    setError('')
    setEliminandoTel(tel)
    try {
      const telefonos = await eliminarTelefono(tel)
      setPerfil(p => ({ ...p, telefonos }))
    } catch (err) {
      setError(err.message)
    } finally {
      setEliminandoTel(null)
    }
  }

  if (loading) return <Cargando />
  // Sin perfil no hay nada que rendear, pero sí una forma de volver a intentarlo.
  if (!perfil) {
    return (
      <ErrorBanner
        mensaje={error || 'No pudimos cargar tu perfil.'}
        onReintentar={reintentar}
      />
    )
  }

  const ultimoTelefono = perfil?.telefonos?.length <= 1

  return (
    <>
      <h1>Mi perfil</h1>

      <ErrorBanner mensaje={error} />
      {success && <p className="success" aria-live="polite">{success}</p>}

      {perfil && (
        <>
          <div className="card">
            <strong>Datos personales</strong>
            <p>{perfil.nombre} {perfil.apellido}</p>
            <p>{perfil.mail}</p>
            <p>{perfil.tipoDocumento}: {perfil.numeroDocumento}</p>
            <p>{perfil.calle} {perfil.numeroDireccion}, {perfil.localidad}, {perfil.pais} ({perfil.codigoPostal})</p>
          </div>

          <div className="card">
            <strong>Identidad</strong>
            {perfil.identidadVerificada ? (
              <p><span className="chip chip-verificada">Verificada</span></p>
            ) : (
              <>
                <p>Tu identidad todavía no está verificada. La necesitás para poder comprar entradas.</p>
                <button className="btn-grande" onClick={handleVerificar} disabled={verificando}>
                  {verificando ? 'Verificando…' : 'Verificar identidad'}
                </button>
              </>
            )}
          </div>

          <div className="card">
            <strong>Teléfonos</strong>

            {/* El motivo va como texto: un botón disabled no muestra tooltip ni recibe foco. */}
            {ultimoTelefono && (
              <p className="telefono-nota">Tiene que quedar al menos un teléfono cargado.</p>
            )}

            {perfil.telefonos.map(tel => (
              <div key={tel} className="telefono-item">
                <span>{tel}</span>
                <button
                  type="button"
                  className="telefono-remove btn-icono"
                  aria-label={`Eliminar el teléfono ${tel}`}
                  onClick={() => setTelAEliminar(tel)}
                  disabled={ultimoTelefono || eliminandoTel === tel}
                >
                  ×
                </button>
              </div>
            ))}

            <form className="telefono-form" onSubmit={handleAgregarTelefono}>
              <label htmlFor="nuevoTelefono">Agregar un teléfono</label>
              <div className="telefono-form-row">
                <input
                  id="nuevoTelefono"
                  name="nuevoTelefono"
                  type="tel"
                  autoComplete="tel"
                  placeholder="099 123 456"
                  value={nuevoTelefono}
                  onChange={e => { setNuevoTelefono(e.target.value); setTelError('') }}
                />
                <button type="submit" disabled={guardandoTelefono}>
                  {guardandoTelefono ? 'Guardando…' : 'Agregar teléfono'}
                </button>
              </div>
            </form>
            {telError && <p className="error" role="alert">{telError}</p>}
          </div>
        </>
      )}

      {telAEliminar && (
        <ConfirmDialog
          titulo="Eliminar teléfono"
          mensaje={`Se va a borrar el teléfono ${telAEliminar} de tu perfil.`}
          confirmar="Eliminar"
          peligro
          onResolve={(ok) => {
            const tel = telAEliminar
            setTelAEliminar(null)
            if (ok) handleEliminarTelefono(tel)
          }}
        />
      )}
    </>
  )
}
