import React, { useState, useRef, useEffect } from 'react'
import { HiOutlineXMark, HiOutlinePencilSquare, HiOutlineCheck } from 'react-icons/hi2'

export default function DescriptionModal({ transaction, onClose, onSave }) {
  const [editing, setEditing] = useState(false)
  const [description, setDescription] = useState(transaction.description)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const textareaRef = useRef(null)

  // Auto-resize textarea to fit content + 1 extra line
  function autoResize() {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    // Add ~1.5em for the extra line (matches the line-height)
    el.style.height = (el.scrollHeight + 24) + 'px'
  }

  useEffect(() => {
    if (editing) {
      autoResize()
    }
  }, [editing, description])

  async function handleSave() {
    if (!description.trim()) {
      setError('La descripción no puede estar vacía')
      return
    }

    setSaving(true)
    setError('')

    try {
      const result = await window.api.transactions.updateDescription(transaction.id, description.trim())
      if (result.success) {
        onSave(description.trim())
        setEditing(false)
      } else {
        setError(result.error || 'Error al guardar')
      }
    } catch {
      setError('Error de conexión')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={e => e.stopPropagation()} style={{ maxWidth: 520 }}>
        <div className="modal-header">
          <h5 className="modal-title">
            {editing ? 'Editar Descripción' : 'Descripción de Transacción'}
          </h5>
          <button className="btn-close" onClick={onClose} />
        </div>

        <div className="modal-body">
          {editing ? (
            <textarea
              ref={textareaRef}
              className="form-control"
              value={description}
              onChange={e => setDescription(e.target.value)}
              autoFocus
              disabled={saving}
              style={{ minHeight: 80, resize: 'vertical', lineHeight: 1.5, fontSize: '0.95rem' }}
            />
          ) : (
            <p className="mb-0" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6, fontSize: '0.95rem' }}>
              {description}
            </p>
          )}

          {error && <p className="text-danger small mt-2 mb-0">{error}</p>}
        </div>

        <div className="modal-footer">
          {editing ? (
            <>
              <button className="btn btn-secondary" onClick={() => { setEditing(false); setDescription(transaction.description); setError('') }} disabled={saving}>
                Cancelar
              </button>
              <button className="btn btn-danger" onClick={handleSave} disabled={saving || !description.trim()}>
                {saving ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" />
                    Guardando...
                  </>
                ) : (
                  <><HiOutlineCheck size={16} /> Guardar</>
                )}
              </button>
            </>
          ) : (
            <>
              <button className="btn btn-secondary" onClick={onClose}>
                Cerrar
              </button>
              <button className="btn btn-outline-danger" onClick={() => setEditing(true)}>
                <HiOutlinePencilSquare size={16} /> Editar
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
