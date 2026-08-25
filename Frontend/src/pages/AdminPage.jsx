import { useState, useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import {
  fetchEstadios,
  fetchSectores,
  updateSectorCapacidad,
  fetchEquipos,
  fetchPartidosAdmin,
  fetchPartidoDetalle,
  createPartido,
  updatePartido,
  deletePartido,
} from '../api/admin'
import { getUser } from '../api/auth'
import Navbar from '../components/Navbar'
import './AdminPage.css'

const EMPTY_FORM = {
  fecha_hora: '',
  idEquipoLocal: '',
  idEquipoVisitante: '',
  idEstadio: '',
  sectores: [],
}

function EstadiosSection({ estadios, loadingEstadios, errorEstadios }) {
  const [selectedEstadio, setSelectedEstadio] = useState(null)
  const [sectores, setSectores] = useState([])
  const [loadingSectores, setLoadingSectores] = useState(false)
  const [sectorEdits, setSectorEdits] = useState({})
  const [sectoresError, setSectoresError] = useState('')

  function handleVerSectores(estadio) {
    if (selectedEstadio?.idEstadio === estadio.idEstadio) {
      setSelectedEstadio(null)
      setSectores([])
      return
    }
    setSelectedEstadio(estadio)
    setLoadingSectores(true)
    setSectorEdits({})
    setSectoresError('')
    fetchSectores(estadio.idEstadio)
      .then(data => {
        setSectores(data)
        const edits = {}
        data.forEach(s => { edits[s.idSector] = { capacidadMaxima: s.capacidadMaxima, saving: false, error: '', success: false } })
        setSectorEdits(edits)
      })
      .catch(err => setSectoresError(err.message))
      .finally(() => setLoadingSectores(false))
  }

  function handleSectorChange(idSector, value) {
    setSectorEdits(prev => ({ ...prev, [idSector]: { ...prev[idSector], capacidadMaxima: value, error: '', success: false } }))
  }

  async function handleSectorSave(idSector) {
    const edit = sectorEdits[idSector]
    setSectorEdits(prev => ({ ...prev, [idSector]: { ...prev[idSector], saving: true, error: '', success: false } }))
    try {
      await updateSectorCapacidad(selectedEstadio.idEstadio, idSector, Number(edit.capacidadMaxima))
      setSectorEdits(prev => ({ ...prev, [idSector]: { ...prev[idSector], saving: false, success: true } }))
    } catch (err) {
      setSectorEdits(prev => ({ ...prev, [idSector]: { ...prev[idSector], saving: false, error: err.message } }))
    }
  }

  return (
    <div>
      <h2>Mis estadios</h2>
      {loadingEstadios && <p>Cargando...</p>}
      {errorEstadios && <p className="error">{errorEstadios}</p>}

      {estadios.map(e => (
        <div key={e.idEstadio} className="card">
          <div className="estadio-card-row">
            <div>
              <strong>{e.nombre}</strong>
              <p>{e.ciudad}, {e.pais} — Capacidad: {e.capacidad}</p>
            </div>
            <button className="btn-sm" onClick={() => handleVerSectores(e)}>
              {selectedEstadio?.idEstadio === e.idEstadio ? 'Ocultar sectores' : 'Ver sectores'}
            </button>
          </div>

          {selectedEstadio?.idEstadio === e.idEstadio && (
            <div className="sector-list">
              {loadingSectores && <p>Cargando sectores...</p>}
              {sectoresError && <p className="error">{sectoresError}</p>}

              {sectores.map(s => {
                const edit = sectorEdits[s.idSector] || {}
                return (
                  <div key={s.idSector} className="sector-row">
                    <span className="sector-name">{s.nombre}</span>
                    <input
                      type="number"
                      value={edit.capacidadMaxima ?? s.capacidadMaxima}
                      min={1}
                      onChange={ev => handleSectorChange(s.idSector, ev.target.value)}
                    />
                    <button
                      className="btn-sm"
                      onClick={() => handleSectorSave(s.idSector)}
                      disabled={edit.saving}
                    >
                      {edit.saving ? 'Guardando...' : 'Guardar'}
                    </button>
                    {edit.success && <span className="inline-success">Guardado</span>}
                    {edit.error && <span className="inline-error">{edit.error}</span>}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

function PartidosSection({ estadios }) {
  const [partidos, setPartidos] = useState([])
  const [loadingPartidos, setLoadingPartidos] = useState(true)
  const [errorPartidos, setErrorPartidos] = useState('')
  const [deleteErrors, setDeleteErrors] = useState({})
  const [showForm, setShowForm] = useState(false)
  const [editingPartido, setEditingPartido] = useState(null)
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [formLoading, setFormLoading] = useState(false)
  const [equipos, setEquipos] = useState([])
  const [editLoading, setEditLoading] = useState(false)

  function loadPartidos() {
    setLoadingPartidos(true)
    setErrorPartidos('')
    fetchPartidosAdmin()
      .then(setPartidos)
      .catch(err => setErrorPartidos(err.message))
      .finally(() => setLoadingPartidos(false))
  }

  useEffect(() => {
    loadPartidos()
  }, [])

  function openNewForm() {
    setEditingPartido(null)
    setFormData(EMPTY_FORM)
    setFormError('')
    fetchEquipos()
      .then(setEquipos)
      .catch(err => setFormError(err.message))
    setShowForm(true)
  }

  async function openEditForm(partido) {
    setEditLoading(true)
    setFormError('')
    try {
      const [equiposList, detalle] = await Promise.all([
        fetchEquipos(),
        fetchPartidoDetalle(partido.idPartido),
      ])

      setEquipos(equiposList)
      setEditingPartido(partido)
      setFormData({
        fecha_hora: ((detalle.fecha_hora || partido.fecha_hora) ?? '').replace(' ', 'T').slice(0, 16),
        idEquipoLocal: detalle.idEquipoLocal ? String(detalle.idEquipoLocal) : '',
        idEquipoVisitante: detalle.idEquipoVisitante ? String(detalle.idEquipoVisitante) : '',
        idEstadio: partido.idEstadio,
        sectores: (detalle.sectores ?? []).map(s => ({
          idSector: s.idSector,
          nombre: s.nombre,
          precio: s.precio !== undefined ? String(s.precio) : '',
        })),
      })
      setShowForm(true)
    } catch (err) {
      setFormError(err.message)
      setShowForm(true)
      setEditingPartido(partido)
    } finally {
      setEditLoading(false)
    }
  }

  async function handleFormEstadioChange(idEstadio) {
    setFormData(prev => ({ ...prev, idEstadio, sectores: [] }))
    if (!idEstadio) return
    try {
      const data = await fetchSectores(Number(idEstadio))
      setFormData(prev => ({ ...prev, sectores: data.map(s => ({ idSector: s.idSector, nombre: s.nombre, precio: '' })) }))
    } catch {
      // deja los sectores vacíos; el usuario puede reintentar cambiando el estadio
    }
  }

  function handleSectorPrecioChange(idSector, precio) {
    setFormData(prev => ({
      ...prev,
      sectores: prev.sectores.map(s => s.idSector === idSector ? { ...s, precio } : s),
    }))
  }

  async function handleFormSubmit(e) {
    e.preventDefault()
    setFormError('')
    setFormLoading(true)
    try {
      const payload = {
        fecha_hora: formData.fecha_hora,
        idEquipoLocal: Number(formData.idEquipoLocal) || undefined,
        idEquipoVisitante: Number(formData.idEquipoVisitante) || undefined,
        sectores: formData.sectores
          .filter(s => s.precio !== '')
          .map(s => ({ idSector: s.idSector, precio: parseFloat(s.precio) })),
      }
      if (!editingPartido) {
        payload.idEstadio = Number(formData.idEstadio)
      }
      // Remove undefined fields for PATCH-style edits
      Object.keys(payload).forEach(k => payload[k] === undefined && delete payload[k])

      if (editingPartido) {
        await updatePartido(editingPartido.idPartido, payload)
      } else {
        await createPartido(payload)
      }
      setShowForm(false)
      loadPartidos()
    } catch (err) {
      setFormError(err.message)
    } finally {
      setFormLoading(false)
    }
  }

  async function handleDelete(partido) {
    if (!window.confirm(`¿Eliminar el partido ${partido.equipo_local} vs ${partido.equipo_visitante}?`)) return
    setDeleteErrors(prev => ({ ...prev, [partido.idPartido]: '' }))
    try {
      await deletePartido(partido.idPartido)
      setPartidos(prev => prev.filter(p => p.idPartido !== partido.idPartido))
    } catch (err) {
      setDeleteErrors(prev => ({ ...prev, [partido.idPartido]: err.message }))
    }
  }

  return (
    <div>
      <div className="section-header">
        <h2>Partidos</h2>
        <button onClick={openNewForm}>+ Nuevo partido</button>
      </div>

      {loadingPartidos && <p>Cargando...</p>}
      {errorPartidos && <p className="error">{errorPartidos}</p>}

      {!loadingPartidos && partidos.length === 0 && !errorPartidos && (
        <p>No hay partidos registrados.</p>
      )}

      {partidos.map(p => (
        <div key={p.idPartido} className="card">
          <div className="partido-card-row">
            <div>
              <strong>{p.equipo_local} vs {p.equipo_visitante}</strong>
              <p className="partido-meta">
                {new Date(p.fecha_hora).toLocaleString('es-UY')} — {p.estadio}, {p.ciudad}
              </p>
            </div>
            <div className="partido-actions">
              <button
                className="btn-sm"
                onClick={() => openEditForm(p)}
                disabled={editLoading}
              >
                {editLoading ? 'Cargando...' : 'Editar'}
              </button>
              <button
                className="btn-sm btn-danger"
                onClick={() => handleDelete(p)}
              >
                Eliminar
              </button>
            </div>
          </div>
          {deleteErrors[p.idPartido] && (
            <p className="error delete-error">{deleteErrors[p.idPartido]}</p>
          )}
        </div>
      ))}

      {/* Formulario crear/editar */}
      {showForm && (
        <div className="modal-overlay">
          <div className="modal-card">
            <h3>{editingPartido ? 'Editar partido' : 'Nuevo partido'}</h3>

            <form onSubmit={handleFormSubmit}>
              <label>
                Fecha y hora
                <input
                  type="datetime-local"
                  required={!editingPartido}
                  value={formData.fecha_hora}
                  onChange={e => setFormData(prev => ({ ...prev, fecha_hora: e.target.value }))}
                />
              </label>

              <label>
                Equipo local
                <select
                  value={formData.idEquipoLocal}
                  onChange={e => setFormData(prev => ({ ...prev, idEquipoLocal: e.target.value }))}
                >
                  <option value="">{editingPartido ? '(sin cambio)' : 'Seleccionar…'}</option>
                  {equipos.map(eq => (
                    <option key={eq.idEquipo} value={String(eq.idEquipo)}>{eq.nombre}</option>
                  ))}
                </select>
              </label>

              <label>
                Equipo visitante
                <select
                  value={formData.idEquipoVisitante}
                  onChange={e => setFormData(prev => ({ ...prev, idEquipoVisitante: e.target.value }))}
                >
                  <option value="">{editingPartido ? '(sin cambio)' : 'Seleccionar…'}</option>
                  {equipos.map(eq => (
                    <option key={eq.idEquipo} value={String(eq.idEquipo)}>{eq.nombre}</option>
                  ))}
                </select>
              </label>

              {!editingPartido && (
                <label>
                  Estadio
                  <select
                    required
                    value={formData.idEstadio}
                    onChange={e => handleFormEstadioChange(e.target.value)}
                  >
                    <option value="">Seleccionar…</option>
                    {estadios.map(est => (
                      <option key={est.idEstadio} value={est.idEstadio}>{est.nombre}</option>
                    ))}
                  </select>
                </label>
              )}

              {formData.sectores.length > 0 && (
                <div>
                  <strong>Precios por sector</strong>
                  {formData.sectores.map(s => (
                    <div key={s.idSector} className="precio-row">
                      <span className="sector-name">{s.nombre}</span>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        placeholder="Precio"
                        value={s.precio}
                        onChange={e => handleSectorPrecioChange(s.idSector, e.target.value)}
                      />
                    </div>
                  ))}
                </div>
              )}

              {formError && <p className="error">{formError}</p>}

              <div className="modal-actions">
                <button type="button" onClick={() => setShowForm(false)}>
                  Cancelar
                </button>
                <button type="submit" disabled={formLoading}>
                  {formLoading ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default function AdminPage({ section }) {
  const user = getUser()

  const [estadios, setEstadios] = useState([])
  const [loadingEstadios, setLoadingEstadios] = useState(true)
  const [errorEstadios, setErrorEstadios] = useState('')

  useEffect(() => {
    fetchEstadios()
      .then(setEstadios)
      .catch(err => setErrorEstadios(err.message))
      .finally(() => setLoadingEstadios(false))
  }, [])

  return (
    <>
      <Navbar />
      <div className="admin-page">
        <div className="section-header">
          <div>
            <h1>Panel Admin</h1>
            <small>Bienvenido, {user?.nombre}</small>
          </div>
        </div>

        <div className="admin-tabs">
          <NavLink
            to="/admin/estadios"
            className={({ isActive }) => isActive ? 'admin-tab active' : 'admin-tab'}
          >
            Estadios &amp; Sectores
          </NavLink>
          <NavLink
            to="/admin/partidos"
            className={({ isActive }) => isActive ? 'admin-tab active' : 'admin-tab'}
          >
            Partidos
          </NavLink>
        </div>

        {section === 'estadios' && (
          <EstadiosSection estadios={estadios} loadingEstadios={loadingEstadios} errorEstadios={errorEstadios} />
        )}

        {section === 'partidos' && <PartidosSection estadios={estadios} />}
      </div>
    </>
  )
}
