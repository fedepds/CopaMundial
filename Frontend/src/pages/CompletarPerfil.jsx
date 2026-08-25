import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getTiposDocumento, completarPerfil, getUser, saveSession, getToken, logout } from '../api/auth'
import PAISES from '../data/paises'
import { perfilSchema, fieldErrors } from '../validation'
import './CompletarPerfil.css'

export default function CompletarPerfil() {
  const navigate = useNavigate()
  const [tiposDocumento, setTiposDocumento] = useState([])
  const [error, setError] = useState('')
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    nombre: '',
    apellido: '',
    pais: '',
    localidad: '',
    calle: '',
    numeroDireccion: '',
    codigoPostal: '',
    tipoDocumento: '',
    numeroDocumento: '',
    telefonos: [''],
  })

  useEffect(() => {
    const user = getUser()
    if (!user || !getToken()) { navigate('/login', { replace: true }); return }
    if (user.rol !== 'cliente' || user.perfilCompleto) { navigate('/' + user.rol, { replace: true }); return }

    getTiposDocumento()
      .then(setTiposDocumento)
      .catch(() => setError('Error al cargar tipos de documento'))
  }, [])

  function handleChange(e) {
    const { name, value } = e.target
    setForm(f => ({ ...f, [name]: value }))
    setErrors(prev => ({ ...prev, [name]: undefined }))
  }

  function handleTelefonoChange(i, value) {
    setForm(f => ({ ...f, telefonos: f.telefonos.map((t, idx) => idx === i ? value : t) }))
    setErrors(prev => ({ ...prev, telefonos: undefined }))
  }

  function addTelefono() {
    setForm(f => ({ ...f, telefonos: [...f.telefonos, ''] }))
  }

  function removeTelefono(i) {
    setForm(f => ({ ...f, telefonos: f.telefonos.filter((_, idx) => idx !== i) }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    const result = perfilSchema.safeParse(form)
    if (!result.success) {
      setErrors(fieldErrors(result.error))
      return
    }
    setErrors({})
    setLoading(true)
    try {
      await completarPerfil(result.data)
      const user = getUser()
      saveSession(getToken(), {
        ...user,
        nombre: result.data.nombre,
        apellido: result.data.apellido,
        perfilCompleto: true,
      })
      navigate('/' + user.rol, { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="completar-page">
      <div className="completar-card">
        <img src="/fifa-logo2.png" alt="FIFA World Cup 2026" className="login-logo" />
        <h1>Completar perfil</h1>
        <p className="completar-subtitle">Para continuar necesitás completar tu información personal.</p>
        <p className="completar-email">{getUser()?.mail}</p>

        <form onSubmit={handleSubmit}>
          <p className="completar-section">Datos personales</p>
          <div className="completar-grid">
            <div className="field">
              <label>Nombre</label>
              <input type="text" name="nombre" value={form.nombre} onChange={handleChange} required />
              {errors.nombre && <span className="error">{errors.nombre}</span>}
            </div>
            <div className="field">
              <label>Apellido</label>
              <input type="text" name="apellido" value={form.apellido} onChange={handleChange} required />
              {errors.apellido && <span className="error">{errors.apellido}</span>}
            </div>
          </div>

          <p className="completar-section">Dirección</p>
          <div className="completar-grid">
            <div className="field">
              <label>País</label>
              <select name="pais" value={form.pais} onChange={handleChange} required>
                <option value="">Seleccioná...</option>
                {PAISES.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
              {errors.pais && <span className="error">{errors.pais}</span>}
            </div>
            <div className="field">
              <label>Localidad</label>
              <input type="text" name="localidad" value={form.localidad} onChange={handleChange} required />
              {errors.localidad && <span className="error">{errors.localidad}</span>}
            </div>
            <div className="field">
              <label>Calle</label>
              <input type="text" name="calle" value={form.calle} onChange={handleChange} required />
              {errors.calle && <span className="error">{errors.calle}</span>}
            </div>
            <div className="field">
              <label>Número</label>
              <input type="number" min="1" name="numeroDireccion" value={form.numeroDireccion} onChange={handleChange} required />
              {errors.numeroDireccion && <span className="error">{errors.numeroDireccion}</span>}
            </div>
            <div className="field">
              <label>Código postal</label>
              <input type="text" name="codigoPostal" value={form.codigoPostal} onChange={handleChange} required />
              {errors.codigoPostal && <span className="error">{errors.codigoPostal}</span>}
            </div>
          </div>

          <p className="completar-section">Documento y contacto</p>
          <div className="completar-grid">
            <div className="field">
              <label>Tipo de documento</label>
              <select name="tipoDocumento" value={form.tipoDocumento} onChange={handleChange} required>
                <option value="">Seleccioná...</option>
                {tiposDocumento.map(t => (
                  <option key={t.id} value={t.id}>{t.tipo}</option>
                ))}
              </select>
              {errors.tipoDocumento && <span className="error">{errors.tipoDocumento}</span>}
            </div>
            <div className="field">
              <label>Número de documento</label>
              <input type="text" inputMode="numeric" name="numeroDocumento" value={form.numeroDocumento} onChange={handleChange} required />
              {errors.numeroDocumento && <span className="error">{errors.numeroDocumento}</span>}
            </div>
            <div className="field field-full">
              <label>Teléfonos</label>
              {form.telefonos.map((tel, i) => (
                <div key={i} className="telefono-row">
                  <input type="tel" value={tel} onChange={e => handleTelefonoChange(i, e.target.value)} required />
                  {form.telefonos.length > 1 && (
                    <button type="button" className="telefono-remove" onClick={() => removeTelefono(i)}>×</button>
                  )}
                  {errors.telefonos?.[i] && <span className="error">{errors.telefonos[i]}</span>}
                </div>
              ))}
              <button type="button" className="telefono-add" onClick={addTelefono}>+ Agregar teléfono</button>
            </div>
          </div>

          {error && <p className="error">{error}</p>}

          <div className="completar-footer">
            <button type="submit" disabled={loading}>
              {loading ? 'Guardando...' : 'Guardar y continuar'}
            </button>
            <button type="button" className="logout" onClick={logout}>Cerrar sesión</button>
          </div>
        </form>
      </div>
    </div>
  )
}
