import { useState, useEffect, useRef, useCallback } from 'react'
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
import ConfirmDialog from '../components/ConfirmDialog'
import ErrorBanner from '../components/ErrorBanner'
import { formatearFecha } from '../format'
import Cargando from '../components/Cargando'
import Campo from '../components/Campo'
import './AdminPage.css'

const EMPTY_FORM = {
  fecha_hora: '',
  idEquipoLocal: '',
  idEquipoVisitante: '',
  idEstadio: '',
  sectores: [],
}

function EstadiosSection({ estadios, loadingEstadios, errorEstadios, recargarEstadios }) {
  const [selectedEstadio, setSelectedEstadio] = useState(null)
  const [sectores, setSectores] = useState([])
  const [loadingSectores, setLoadingSectores] = useState(false)
  const [sectorEdits, setSectorEdits] = useState({})
  const [sectoresError, setSectoresError] = useState('')

  function cargarSectores(estadio) {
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

  function handleVerSectores(estadio) {
    if (selectedEstadio?.idEstadio === estadio.idEstadio) {
      setSelectedEstadio(null)
      setSectores([])
      return
    }
    setSelectedEstadio(estadio)
    cargarSectores(estadio)
  }

  function handleSectorChange(idSector, value) {
    setSectorEdits(prev => ({ ...prev, [idSector]: { ...prev[idSector], capacidadMaxima: value, error: '', success: false } }))
  }

  async function handleSectorSave(idSector) {
    const edit = sectorEdits[idSector]
    // Number('') es 0: vaciar el campo mandaba capacidad 0 al backend sin avisar.
    const capacidad = Number(edit.capacidadMaxima)
    if (!Number.isInteger(capacidad) || capacidad < 1) {
      setSectorEdits(prev => ({ ...prev, [idSector]: { ...prev[idSector], error: 'Ingresá una capacidad de 1 o más.' } }))
      return
    }
    setSectorEdits(prev => ({ ...prev, [idSector]: { ...prev[idSector], saving: true, error: '', success: false } }))
    try {
      await updateSectorCapacidad(selectedEstadio.idEstadio, idSector, capacidad)
      setSectorEdits(prev => ({ ...prev, [idSector]: { ...prev[idSector], saving: false, success: true } }))
      // El "Guardado" antes se quedaba pegado para siempre.
      setTimeout(() => {
        setSectorEdits(prev => (
          prev[idSector] ? { ...prev, [idSector]: { ...prev[idSector], success: false } } : prev
        ))
      }, 3000)
    } catch (err) {
      setSectorEdits(prev => ({ ...prev, [idSector]: { ...prev[idSector], saving: false, error: err.message } }))
    }
  }

  return (
    <div>
      <h2>Mis estadios</h2>
      {loadingEstadios && <Cargando />}
      <ErrorBanner mensaje={errorEstadios} onReintentar={recargarEstadios} reintentando={loadingEstadios} />

      {estadios.map(e => (
        <div key={e.idEstadio} className="card">
          <div className="estadio-card-row">
            <div>
              <strong>{e.nombre}</strong>
              <p>{e.ciudad}, {e.pais} — Capacidad: {e.capacidad}</p>
            </div>
            <button
              className="btn-chico"
              aria-expanded={selectedEstadio?.idEstadio === e.idEstadio}
              onClick={() => handleVerSectores(e)}
            >
              {selectedEstadio?.idEstadio === e.idEstadio ? 'Ocultar sectores' : 'Ver sectores'}
            </button>
          </div>

          {selectedEstadio?.idEstadio === e.idEstadio && (
            <div className="sector-list">
              {loadingSectores && <Cargando texto="Cargando sectores…" />}
              <ErrorBanner
                mensaje={sectoresError}
                onReintentar={() => cargarSectores(e)}
                reintentando={loadingSectores}
              />

              {sectores.map(s => {
                const edit = sectorEdits[s.idSector] || {}
                const inputId = `capacidad-${s.idSector}`
                return (
                  <div key={s.idSector} className="sector-row">
                    <label className="sector-name" htmlFor={inputId}>
                      {s.nombre}
                    </label>
                    <input
                      id={inputId}
                      type="number"
                      value={edit.capacidadMaxima ?? s.capacidadMaxima}
                      min={1}
                      onChange={ev => handleSectorChange(s.idSector, ev.target.value)}
                    />
                    <button
                      className="btn-chico"
                      onClick={() => handleSectorSave(s.idSector)}
                      disabled={edit.saving}
                    >
                      {edit.saving ? 'Guardando…' : 'Guardar'}
                    </button>
                    <span aria-live="polite">
                      {edit.success && <span className="inline-success">Guardado</span>}
                    </span>
                    {edit.error && <span className="inline-error" role="alert">{edit.error}</span>}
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
  // Antes era un booleano compartido: editar uno deshabilitaba TODOS los botones.
  const [editandoId, setEditandoId] = useState(null)
  const [aBorrar, setABorrar] = useState(null)
  const [borrando, setBorrando] = useState(null)
  const dialogRef = useRef(null)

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

  // showModal() da Escape, focus trap y devolución del foco sin escribir nada de eso.
  // El !open es por StrictMode: reabrir un <dialog> abierto tira InvalidStateError.
  useEffect(() => {
    if (showForm && dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal()
    }
  }, [showForm])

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
    setEditandoId(partido.idPartido)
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
      setEditandoId(null)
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

  function cerrarForm() {
    dialogRef.current?.close()
    setShowForm(false)
  }

  async function handleFormSubmit(e) {
    e.preventDefault()
    setFormError('')
    setFormLoading(true)
    try {
      const campos = {
        fecha_hora: formData.fecha_hora,
        idEquipoLocal: Number(formData.idEquipoLocal) || undefined,
        idEquipoVisitante: Number(formData.idEquipoVisitante) || undefined,
        sectores: formData.sectores
          .filter(s => s.precio !== '')
          .map(s => ({ idSector: s.idSector, precio: parseFloat(s.precio) })),
        ...(editingPartido ? {} : { idEstadio: Number(formData.idEstadio) }),
      }
      // En edición el backend hace PATCH: los campos sin tocar no se mandan.
      const payload = Object.fromEntries(
        Object.entries(campos).filter(([, v]) => v !== undefined)
      )

      if (editingPartido) {
        await updatePartido(editingPartido.idPartido, payload)
      } else {
        await createPartido(payload)
      }
      cerrarForm()
      loadPartidos()
    } catch (err) {
      setFormError(err.message)
    } finally {
      setFormLoading(false)
    }
  }

  // El botón seguía activo durante el pedido: dos toques mandaban dos DELETE.
  async function handleDelete(partido) {
    if (borrando) return
    setDeleteErrors(prev => ({ ...prev, [partido.idPartido]: '' }))
    setBorrando(partido.idPartido)
    try {
      await deletePartido(partido.idPartido)
      setPartidos(prev => prev.filter(p => p.idPartido !== partido.idPartido))
    } catch (err) {
      setDeleteErrors(prev => ({ ...prev, [partido.idPartido]: err.message }))
    } finally {
      setBorrando(null)
    }
  }

  return (
    <div>
      <div className="section-header">
        <h2>Partidos</h2>
        <button onClick={openNewForm}>+ Nuevo partido</button>
      </div>

      {loadingPartidos && <Cargando />}
      <ErrorBanner mensaje={errorPartidos} onReintentar={loadPartidos} reintentando={loadingPartidos} />

      {!loadingPartidos && partidos.length === 0 && !errorPartidos && (
        <p>No hay partidos registrados.</p>
      )}

      {partidos.map(p => (
        <div key={p.idPartido} className="card">
          <div className="partido-card-row">
            <div>
              <strong>{p.equipo_local} vs {p.equipo_visitante}</strong>
              <p className="partido-meta">
                {formatearFecha(p.fecha_hora)} — {p.estadio}, {p.ciudad}
              </p>
            </div>
            <div className="partido-actions">
              <button
                className="btn-chico"
                onClick={() => openEditForm(p)}
                disabled={editandoId === p.idPartido}
              >
                {editandoId === p.idPartido ? 'Cargando…' : 'Editar'}
              </button>
              <button
                className="btn-chico btn-peligro"
                onClick={() => setABorrar(p)}
                disabled={borrando === p.idPartido}
              >
                {borrando === p.idPartido ? 'Eliminando…' : 'Eliminar'}
              </button>
            </div>
          </div>
          {deleteErrors[p.idPartido] && (
            <p className="error delete-error" role="alert">{deleteErrors[p.idPartido]}</p>
          )}
        </div>
      ))}

      {/* Formulario crear/editar */}
      {showForm && (
        <dialog
          ref={dialogRef}
          className="dialog"
          aria-labelledby="form-partido-titulo"
          onClose={() => setShowForm(false)}
        >
          <h2 id="form-partido-titulo">{editingPartido ? 'Editar partido' : 'Nuevo partido'}</h2>

          <form onSubmit={handleFormSubmit}>
            <Campo id="fecha_hora" label="Fecha y hora">
              <input
                id="fecha_hora"
                type="datetime-local"
                required={!editingPartido}
                value={formData.fecha_hora}
                onChange={e => setFormData(prev => ({ ...prev, fecha_hora: e.target.value }))}
              />
            </Campo>

            <Campo id="idEquipoLocal" label="Equipo local">
              <select
                id="idEquipoLocal"
                value={formData.idEquipoLocal}
                onChange={e => setFormData(prev => ({ ...prev, idEquipoLocal: e.target.value }))}
              >
                <option value="">{editingPartido ? 'Dejar como está' : 'Seleccionar…'}</option>
                {equipos.map(eq => (
                  <option key={eq.idEquipo} value={String(eq.idEquipo)}>{eq.nombre}</option>
                ))}
              </select>
            </Campo>

            <Campo id="idEquipoVisitante" label="Equipo visitante">
              <select
                id="idEquipoVisitante"
                value={formData.idEquipoVisitante}
                onChange={e => setFormData(prev => ({ ...prev, idEquipoVisitante: e.target.value }))}
              >
                <option value="">{editingPartido ? 'Dejar como está' : 'Seleccionar…'}</option>
                {equipos.map(eq => (
                  <option key={eq.idEquipo} value={String(eq.idEquipo)}>{eq.nombre}</option>
                ))}
              </select>
            </Campo>

            {!editingPartido && (
              <Campo id="idEstadio" label="Estadio">
                <select
                  id="idEstadio"
                  required
                  value={formData.idEstadio}
                  onChange={e => handleFormEstadioChange(e.target.value)}
                >
                  <option value="">Seleccionar…</option>
                  {estadios.map(est => (
                    <option key={est.idEstadio} value={est.idEstadio}>{est.nombre}</option>
                  ))}
                </select>
              </Campo>
            )}

            {formData.sectores.length > 0 && (
              <fieldset className="precios">
                <legend>Precios por sector</legend>
                {formData.sectores.map(s => (
                  <div key={s.idSector} className="precio-row">
                    <label className="sector-name" htmlFor={`precio-${s.idSector}`}>
                      {s.nombre}
                    </label>
                    <input
                      id={`precio-${s.idSector}`}
                      type="number"
                      min={0}
                      step="0.01"
                      placeholder="0.00"
                      value={s.precio}
                      onChange={e => handleSectorPrecioChange(s.idSector, e.target.value)}
                    />
                  </div>
                ))}
              </fieldset>
            )}

            {formError && <p className="error" role="alert">{formError}</p>}

            <div className="modal-actions">
              <button type="button" className="btn-secundario btn-grande" onClick={cerrarForm}>
                Cancelar
              </button>
              <button type="submit" disabled={formLoading}>
                {formLoading ? 'Guardando…' : 'Guardar'}
              </button>
            </div>
          </form>
        </dialog>
      )}

      {aBorrar && (
        <ConfirmDialog
          titulo="Eliminar partido"
          mensaje={`Se va a eliminar ${aBorrar.equipo_local} vs ${aBorrar.equipo_visitante}. No se puede deshacer.`}
          confirmar="Eliminar partido"
          peligro
          onResolve={(ok) => {
            const partido = aBorrar
            setABorrar(null)
            if (ok) handleDelete(partido)
          }}
        />
      )}
    </div>
  )
}

export default function AdminPage({ section }) {
  const user = getUser()

  const [estadios, setEstadios] = useState([])
  const [loadingEstadios, setLoadingEstadios] = useState(true)
  const [errorEstadios, setErrorEstadios] = useState('')

  const traerEstadios = useCallback(() => (
    fetchEstadios()
      .then(data => { setEstadios(data); setErrorEstadios('') })
      .catch(err => setErrorEstadios(err.message))
      .finally(() => setLoadingEstadios(false))
  ), [])

  useEffect(() => { traerEstadios() }, [traerEstadios])

  // El estado "cargando" se toca sólo acá: dentro del effect, un setState
  // sincrónico dispara renders en cascada (react-hooks/set-state-in-effect).
  function reintentarEstadios() {
    setLoadingEstadios(true)
    setErrorEstadios('')
    traerEstadios()
  }

  return (
    <div className="admin-page">
      <div className="section-header">
        <div>
          <h1>Panel Admin</h1>
          <p className="admin-saludo">Bienvenido, {user?.nombre}</p>
        </div>
      </div>

      <nav className="admin-tabs" aria-label="Secciones del panel">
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
      </nav>

      {section === 'estadios' && (
        <EstadiosSection
          estadios={estadios}
          loadingEstadios={loadingEstadios}
          errorEstadios={errorEstadios}
          recargarEstadios={reintentarEstadios}
        />
      )}

      {section === 'partidos' && <PartidosSection estadios={estadios} />}
    </div>
  )
}
