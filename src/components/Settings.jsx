import React, { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { api } from '../api'
import {
  HiOutlineCog6Tooth,
  HiOutlineLockClosed,
  HiOutlineEye,
  HiOutlineEyeSlash
} from 'react-icons/hi2'

export default function Settings() {
  const { logout } = useAuth()
  const [oldPin, setOldPin] = useState('')
  const [newPin, setNewPin] = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [message, setMessage] = useState({ type: '', text: '' })
  const [saving, setSaving] = useState(false)
  const [showOldPin, setShowOldPin] = useState(false)
  const [showNewPin, setShowNewPin] = useState(false)
  const [showConfirmPin, setShowConfirmPin] = useState(false)

  async function handleChangePin(e) {
    e.preventDefault()
    setMessage({ type: '', text: '' })

    if (newPin.length < 4) {
      setMessage({ type: 'danger', text: 'El nuevo PIN debe tener al menos 4 dígitos' })
      return
    }
    if (newPin !== confirmPin) {
      setMessage({ type: 'danger', text: 'Los PIN nuevos no coinciden' })
      return
    }

    setSaving(true)
    try {
      const result = await api.auth.changePin(oldPin, newPin)
      if (result.success) {
        setMessage({ type: 'success', text: 'PIN actualizado correctamente' })
        setOldPin('')
        setNewPin('')
        setConfirmPin('')
      } else {
        setMessage({ type: 'danger', text: result.error || 'Error al cambiar PIN' })
      }
    } catch {
      setMessage({ type: 'danger', text: 'Error de conexión' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h2 className="page-title">Ajustes</h2>
        <p className="page-subtitle">Configuración del sistema</p>
      </div>

      <div className="row g-4">
        <div className="col-md-6">
          <div className="card">
            <div className="card-header">
              <h5 className="mb-0"><HiOutlineLockClosed size={18} /> Cambiar PIN</h5>
            </div>
            <div className="card-body">
              <form onSubmit={handleChangePin}>
                <div className="mb-3">
                  <label className="form-label">PIN Actual</label>
                  <div className="input-group">
                    <input
                      type={showOldPin ? 'text' : 'password'}
                      className="form-control"
                      value={oldPin}
                      onChange={e => setOldPin(e.target.value)}
                      maxLength={6}
                      inputMode="numeric"
                      autoComplete="off"
                    />
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setShowOldPin(!showOldPin)}
                      tabIndex={-1}
                      title={showOldPin ? 'Ocultar PIN' : 'Mostrar PIN'}
                    >
                      {showOldPin ? <HiOutlineEyeSlash size={18} /> : <HiOutlineEye size={18} />}
                    </button>
                  </div>
                </div>
                <div className="mb-3">
                  <label className="form-label">Nuevo PIN</label>
                  <div className="input-group">
                    <input
                      type={showNewPin ? 'text' : 'password'}
                      className="form-control"
                      value={newPin}
                      onChange={e => setNewPin(e.target.value)}
                      maxLength={6}
                      inputMode="numeric"
                      autoComplete="off"
                    />
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setShowNewPin(!showNewPin)}
                      tabIndex={-1}
                      title={showNewPin ? 'Ocultar PIN' : 'Mostrar PIN'}
                    >
                      {showNewPin ? <HiOutlineEyeSlash size={18} /> : <HiOutlineEye size={18} />}
                    </button>
                  </div>
                </div>
                <div className="mb-3">
                  <label className="form-label">Confirmar Nuevo PIN</label>
                  <div className="input-group">
                    <input
                      type={showConfirmPin ? 'text' : 'password'}
                      className="form-control"
                      value={confirmPin}
                      onChange={e => setConfirmPin(e.target.value)}
                      maxLength={6}
                      inputMode="numeric"
                      autoComplete="off"
                    />
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setShowConfirmPin(!showConfirmPin)}
                      tabIndex={-1}
                      title={showConfirmPin ? 'Ocultar PIN' : 'Mostrar PIN'}
                    >
                      {showConfirmPin ? <HiOutlineEyeSlash size={18} /> : <HiOutlineEye size={18} />}
                    </button>
                  </div>
                </div>
                {message.text && (
                  <div className={`alert alert-${message.type} py-2 small`} role="alert">
                    {message.text}
                  </div>
                )}
                <button
                  type="submit"
                  className="btn btn-danger"
                  disabled={saving || !oldPin || !newPin || !confirmPin}
                >
                  {saving ? 'Actualizando...' : 'Actualizar PIN'}
                </button>
              </form>
            </div>
          </div>
        </div>

        <div className="col-md-6">
          <div className="card">
            <div className="card-header">
              <h5 className="mb-0"><HiOutlineCog6Tooth size={18} /> Información</h5>
            </div>
            <div className="card-body">
              <div className="mb-3">
                <label className="text-muted small">Versión</label>
                <p className="mb-0 fw-medium">The Base v1.0.0</p>
              </div>
              <div className="mb-3">
                <label className="text-muted small">Tecnología</label>
                <p className="mb-0 fw-medium">Electron + React + SQLite</p>
              </div>
              <hr />
              <button className="btn btn-outline-danger w-100" onClick={logout}>
                <HiOutlineLockClosed size={16} /> Cerrar Sesión
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
