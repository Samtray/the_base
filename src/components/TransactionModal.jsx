import React, { useState, useRef } from 'react'
import {
  HiOutlinePlusCircle,
  HiOutlineMinusCircle,
  HiOutlineCamera,
  HiOutlineXMark
} from 'react-icons/hi2'

import { api } from '../api'

export default function TransactionModal({ customer, type, onClose, onSave }) {
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')

  function handleAmountChange(e) {
    // Only allow whole numbers — strip any non-digit characters
    const val = e.target.value.replace(/\D/g, '')
    setAmount(val)
  }
  const [photo, setPhoto] = useState(null)
  const [photoMime, setPhotoMime] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const fileInputRef = useRef(null)

  async function handleSelectPhoto() {
    try {
      const result = await api.dialog.openImage()
      if (result.file) {
        setPhoto(result.file.data)
        setPhotoMime(result.file.mime)
      }
    } catch (err) {
      console.error('Failed to open image:', err)
    }
  }

  function handleDrop(e) {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader()
      reader.onload = (ev) => {
        setPhoto(ev.target.result)
        setPhotoMime(file.type)
      }
      reader.readAsDataURL(file)
    }
  }

  async function handleSubmit() {
    if (!amount || parseInt(amount, 10) <= 0) {
      setError('Ingresa un monto válido')
      return
    }
    if (!description.trim()) {
      setError('Ingresa una descripción')
      return
    }

    setSaving(true)
    setError('')

    const result = await onSave({
      customerId: customer.id,
      type,
      amount: parseInt(amount, 10),
      description: description.trim(),
      photoBase64: photo || null,
      photoMime: photoMime || null
    })

    if (!result.success) {
      setError(result.error || 'Error al guardar la transacción')
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card transaction-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h5 className="modal-title">
            {type === 'add' ? <><HiOutlinePlusCircle size={18} /> Agregar Crédito</> : <><HiOutlineMinusCircle size={18} /> Restar</>}
          </h5>
          <button className="btn-close" onClick={onClose} />
        </div>

        <div className="modal-body">
          <div className="mb-3">
            <label className="form-label">Cliente</label>
            <div className="form-control-plaintext fw-medium">
              {customer.name}
              <span className="text-muted ms-2">
                (Saldo: ${customer.balance.toLocaleString('es-MX', { minimumFractionDigits: 0 })})
              </span>
            </div>
          </div>

          <div className="mb-3">
            <label className="form-label">Tipo de Transacción</label>
            <div className="d-flex gap-2">
              <button
                className={`btn flex-fill ${type === 'add' ? 'btn-success' : 'btn-outline-success'}`}
                onClick={() => {}}
                disabled
              >
                <HiOutlinePlusCircle size={16} /> Agregar
              </button>
              <button
                className={`btn flex-fill ${type === 'decrement' ? 'btn-danger' : 'btn-outline-danger'}`}
                onClick={() => {}}
                disabled
              >
                <HiOutlineMinusCircle size={16} /> Restar
              </button>
            </div>
          </div>

          <div className="mb-3">
            <label className="form-label">Monto</label>
            <div className="input-group">
              <span className="input-group-text">$</span>
              <input
                type="number"
                className="form-control form-control-lg"
                step="1"
                min="1"
                value={amount}
                onChange={handleAmountChange}
                placeholder="0"
                autoFocus
              />
              <span className="input-group-text">MXN</span>
            </div>
          </div>

          <div className="mb-3">
            <label className="form-label">Descripción</label>
            <textarea
              className="form-control"
              rows="2"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Describe lo que se intercambió..."
            />
          </div>

          <div className="mb-3">
            <label className="form-label">Foto (opcional)</label>
            <div
              className={`photo-upload-zone ${photo ? 'has-photo' : ''}`}
              onClick={handleSelectPhoto}
              onDrop={handleDrop}
              onDragOver={e => e.preventDefault()}
            >
              {photo ? (
                <div className="photo-preview">
                  <img src={photo} alt="Preview" />
                  <button
                    className="btn btn-sm btn-danger photo-remove"
                    onClick={e => {
                      e.stopPropagation()
                      setPhoto(null)
                      setPhotoMime(null)
                    }}
                  >
                    <HiOutlineXMark size={12} />
                  </button>
                </div>
              ) : (
                <div className="photo-placeholder">
                  <span className="photo-icon"><HiOutlineCamera size={24} /></span>
                  <p className="mb-0">Haz clic o arrastra una imagen aquí</p>
                  <small className="text-muted">JPG, PNG o WebP</small>
                </div>
              )}
            </div>
          </div>

          {error && <p className="text-danger small">{error}</p>}
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button
            className={`btn ${type === 'add' ? 'btn-success' : 'btn-danger'}`}
            onClick={handleSubmit}
            disabled={saving || !amount || !description.trim()}
          >
            {saving ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" role="status" />
                Guardando...
              </>
            ) : (
              `Guardar`
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
