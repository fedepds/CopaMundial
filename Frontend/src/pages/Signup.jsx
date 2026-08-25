import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { signup, saveSession } from '../api/auth'
import { signupSchema, fieldErrors } from '../validation'

export default function Signup() {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    mail: '', password: '', nombre: '', apellido: '',
    pais: '', localidad: '', calle: '', numeroDireccion: '',
    tipoDocumento: 1, numeroDocumento: '', telefono: '',
  })

  function handleChange(e) {
    const { name, value } = e.target
    setForm(f => ({ ...f, [name]: value }))
    setErrors(prev => ({ ...prev, [name]: undefined }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    const result = signupSchema.safeParse(form)
    if (!result.success) {
      setErrors(fieldErrors(result.error))
      return
    }
    setErrors({})
    setLoading(true)
    try {
      const { telefono, ...rest } = result.data
      const data = await signup({ ...rest, telefonos: [telefono] })
      saveSession(data.token, data.usuario)
      navigate('/cliente', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1>Registrarse</h1>
      <form onSubmit={handleSubmit}>
        <label>Nombre</label>
        <input name="nombre" value={form.nombre} onChange={handleChange} required />
        {errors.nombre && <span className="error">{errors.nombre}</span>}
        <label>Apellido</label>
        <input name="apellido" value={form.apellido} onChange={handleChange} required />
        {errors.apellido && <span className="error">{errors.apellido}</span>}
        <label>Email</label>
        <input name="mail" type="email" value={form.mail} onChange={handleChange} required />
        {errors.mail && <span className="error">{errors.mail}</span>}
        <label>Contraseña</label>
        <input name="password" type="password" value={form.password} onChange={handleChange} required />
        {errors.password && <span className="error">{errors.password}</span>}
        <label>País</label>
        <input name="pais" value={form.pais} onChange={handleChange} required />
        {errors.pais && <span className="error">{errors.pais}</span>}
        <label>Localidad</label>
        <input name="localidad" value={form.localidad} onChange={handleChange} required />
        {errors.localidad && <span className="error">{errors.localidad}</span>}
        <label>Calle</label>
        <input name="calle" value={form.calle} onChange={handleChange} required />
        {errors.calle && <span className="error">{errors.calle}</span>}
        <label>Número de dirección</label>
        <input name="numeroDireccion" type="number" min="1" value={form.numeroDireccion} onChange={handleChange} required />
        {errors.numeroDireccion && <span className="error">{errors.numeroDireccion}</span>}
        <label>Tipo de documento</label>
        <select name="tipoDocumento" value={form.tipoDocumento} onChange={handleChange}>
          <option value={1}>Cédula de Identidad</option>
          <option value={2}>Pasaporte</option>
          <option value={3}>DNI</option>
        </select>
        {errors.tipoDocumento && <span className="error">{errors.tipoDocumento}</span>}
        <label>Número de documento</label>
        <input name="numeroDocumento" inputMode="numeric" value={form.numeroDocumento} onChange={handleChange} required />
        {errors.numeroDocumento && <span className="error">{errors.numeroDocumento}</span>}
        <label>Teléfono</label>
        <input name="telefono" type="tel" value={form.telefono} onChange={handleChange} required />
        {errors.telefono && <span className="error">{errors.telefono}</span>}

        {error && <p className="error">{error}</p>}
        <button type="submit" disabled={loading}>
          {loading ? 'Registrando...' : 'Crear cuenta'}
        </button>
      </form>
      <button className="logout" onClick={() => navigate('/login')}>← Volver</button>
    </div>
  )
}
