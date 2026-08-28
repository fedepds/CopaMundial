import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getTiposDocumento, completarPerfil, getUser, saveSession, getToken, logout } from '../api/auth'
import PAISES from '../data/paises'
import { perfilSchema, fieldErrors } from '../validation'
import Campo from '../components/Campo'
import './CompletarPerfil.css'

const FORM_VACIO = {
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
}

export default function CompletarPerfil() {
  const navigate = useNavigate()
  const [tiposDocumento, setTiposDocumento] = useState([])
  const [error, setError] = useState('')
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState(FORM_VACIO)

  useEffect(() => {
    const user = getUser()
    if (!user || !getToken()) { navigate('/login', { replace: true }); return }
    if (user.rol !== 'cliente' || user.perfilCompleto) { navigate('/' + user.rol, { replace: true }); return }

    getTiposDocumento()
      .then(setTiposDocumento)
      .catch(() => setError('No se pudieron cargar los tipos de documento. Recargá la página.'))
  }, [navigate])

  // Form largo: avisar antes de perderlo a medio llenar.
  useEffect(() => {
    const sucio = Object.values(form).some(v => (Array.isArray(v) ? v.some(Boolean) : v))
    if (!sucio) return
    const avisar = (e) => e.preventDefault()
    window.addEventListener('beforeunload', avisar)
    return () => window.removeEventListener('beforeunload', avisar)
  }, [form])

  // Ata cada control con su mensaje de error sin repetirlo en los 10 campos.
  const errProps = (name) =>
    errors[name] ? { 'aria-invalid': true, 'aria-describedby': `${name}-error` } : {}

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
      const nuevos = fieldErrors(result.error)
      setErrors(nuevos)
      // Sin esto, en un form de 10 campos el error puede quedar fuera de pantalla.
      const primero = Object.keys(nuevos)[0]
      const id = primero === 'telefonos'
        ? `telefono-${nuevos.telefonos.findIndex(Boolean)}`
        : primero
      document.getElementById(id)?.focus()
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
    <main className="completar-page">
      <div className="completar-card">
        <img src="/fifa-logo2.png" alt="" className="login-logo" width="700" height="700" />
        <h1>Completar perfil</h1>
        <p className="completar-subtitle">Para continuar necesitás completar tu información personal.</p>
        <p className="completar-email">{getUser()?.mail}</p>

        <form onSubmit={handleSubmit} noValidate>
          <h2 className="completar-section">Datos personales</h2>
          <div className="completar-grid">
            <Campo id="nombre" label="Nombre" error={errors.nombre}>
              <input id="nombre" name="nombre" type="text" autoComplete="given-name"
                value={form.nombre} onChange={handleChange} {...errProps('nombre')} />
            </Campo>
            <Campo id="apellido" label="Apellido" error={errors.apellido}>
              <input id="apellido" name="apellido" type="text" autoComplete="family-name"
                value={form.apellido} onChange={handleChange} {...errProps('apellido')} />
            </Campo>
          </div>

          <h2 className="completar-section">Dirección</h2>
          <div className="completar-grid">
            <Campo id="pais" label="País" error={errors.pais}>
              <select id="pais" name="pais" autoComplete="country-name"
                value={form.pais} onChange={handleChange} {...errProps('pais')}>
                <option value="">Seleccioná…</option>
                {PAISES.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </Campo>
            <Campo id="localidad" label="Localidad" error={errors.localidad}>
              <input id="localidad" name="localidad" type="text" autoComplete="address-level2"
                value={form.localidad} onChange={handleChange} {...errProps('localidad')} />
            </Campo>
            <Campo id="calle" label="Calle" error={errors.calle}>
              <input id="calle" name="calle" type="text" autoComplete="street-address"
                value={form.calle} onChange={handleChange} {...errProps('calle')} />
            </Campo>
            <Campo id="numeroDireccion" label="Número" error={errors.numeroDireccion}>
              {/* type="text" + inputMode: type="number" cambia el valor con la rueda del mouse.
                  perfilSchema ya hace z.coerce.number(), no hay que tocar la validación. */}
              <input id="numeroDireccion" name="numeroDireccion" type="text" inputMode="numeric"
                autoComplete="off" value={form.numeroDireccion} onChange={handleChange}
                {...errProps('numeroDireccion')} />
            </Campo>
            <Campo id="codigoPostal" label="Código postal" error={errors.codigoPostal}>
              <input id="codigoPostal" name="codigoPostal" type="text" inputMode="numeric"
                autoComplete="postal-code" value={form.codigoPostal} onChange={handleChange}
                {...errProps('codigoPostal')} />
            </Campo>
          </div>

          <h2 className="completar-section">Documento y contacto</h2>
          <div className="completar-grid">
            <Campo id="tipoDocumento" label="Tipo de documento" error={errors.tipoDocumento}>
              <select id="tipoDocumento" name="tipoDocumento" autoComplete="off"
                value={form.tipoDocumento} onChange={handleChange} {...errProps('tipoDocumento')}>
                <option value="">Seleccioná…</option>
                {tiposDocumento.map(t => (
                  <option key={t.id} value={t.id}>{t.tipo}</option>
                ))}
              </select>
            </Campo>
            <Campo id="numeroDocumento" label="Número de documento" error={errors.numeroDocumento}>
              <input id="numeroDocumento" name="numeroDocumento" type="text" inputMode="numeric"
                autoComplete="off" spellCheck={false} value={form.numeroDocumento}
                onChange={handleChange} {...errProps('numeroDocumento')} />
            </Campo>

            <fieldset className="field field-full">
              <legend>Teléfonos</legend>
              {form.telefonos.map((tel, i) => (
                <div key={i} className="telefono-row">
                  <label className="sr-only" htmlFor={`telefono-${i}`}>Teléfono {i + 1}</label>
                  <input
                    id={`telefono-${i}`}
                    type="tel"
                    autoComplete="tel"
                    placeholder="099 123 456"
                    value={tel}
                    onChange={e => handleTelefonoChange(i, e.target.value)}
                    aria-invalid={errors.telefonos?.[i] ? true : undefined}
                    aria-describedby={errors.telefonos?.[i] ? `telefono-${i}-error` : undefined}
                  />
                  {form.telefonos.length > 1 && (
                    <button type="button" className="telefono-remove btn-icono"
                      aria-label={`Quitar el teléfono ${i + 1}`}
                      onClick={() => removeTelefono(i)}>×</button>
                  )}
                  {errors.telefonos?.[i] && (
                    <span className="error" id={`telefono-${i}-error`}>{errors.telefonos[i]}</span>
                  )}
                </div>
              ))}
              <button type="button" className="telefono-add" onClick={addTelefono}>
                + Agregar teléfono
              </button>
            </fieldset>
          </div>

          {error && <p className="error" role="alert">{error}</p>}

          <div className="completar-footer">
            <button type="submit" disabled={loading}>
              {loading ? 'Guardando…' : 'Guardar y continuar'}
            </button>
            <button type="button" className="logout" onClick={logout}>Cerrar sesión</button>
          </div>
        </form>
      </div>
    </main>
  )
}
