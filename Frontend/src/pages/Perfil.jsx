import { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import { getPerfil, verificarIdentidad, actualizarTelefonos, eliminarTelefono } from '../api/auth'
import { telefonoSchema } from '../validation'
import './Perfil.css'

export default function Perfil() {
  const [perfil, setPerfil] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [verificando, setVerificando] = useState(false)
  const [nuevoTelefono, setNuevoTelefono] = useState('')
  const [telError, setTelError] = useState('')
  const [guardandoTelefono, setGuardandoTelefono] = useState(false)

  useEffect(() => {
    getPerfil()
      .then(setPerfil)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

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

  async function handleEliminarTelefono(tel) {
    setError('')
    try {
      const telefonos = await eliminarTelefono(tel)
      setPerfil(p => ({ ...p, telefonos }))
    } catch (err) {
      setError(err.message)
    }
  }

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="page"><p>Cargando...</p></div>
      </>
    )
  }

  return (
    <>
      <Navbar />
      <div className="page">
        <h1>Mi perfil</h1>

        {error && <p className="error">{error}</p>}
        {success && <p className="success">{success}</p>}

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
                  <button onClick={handleVerificar} disabled={verificando}>
                    {verificando ? 'Verificando...' : 'Verificar identidad'}
                  </button>
                </>
              )}
            </div>

            <div className="card">
              <strong>Teléfonos</strong>
              {perfil.telefonos.map(tel => (
                <div key={tel} className="telefono-item">
                  <span>{tel}</span>
                  <button
                    type="button"
                    className="telefono-remove"
                    onClick={() => handleEliminarTelefono(tel)}
                    disabled={perfil.telefonos.length <= 1}
                    title={perfil.telefonos.length <= 1 ? 'Debe quedar al menos un teléfono' : 'Eliminar'}
                  >
                    ×
                  </button>
                </div>
              ))}

              <form className="telefono-form" onSubmit={handleAgregarTelefono}>
                <input
                  type="tel"
                  placeholder="Nuevo teléfono"
                  value={nuevoTelefono}
                  onChange={e => { setNuevoTelefono(e.target.value); setTelError('') }}
                />
                <button type="submit" disabled={guardandoTelefono}>
                  {guardandoTelefono ? 'Guardando...' : 'Agregar teléfono'}
                </button>
              </form>
              {telError && <span className="error">{telError}</span>}
            </div>
          </>
        )}
      </div>
    </>
  )
}
