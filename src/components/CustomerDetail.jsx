import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { AnimatedNumber } from './AnimatedNumber'
import { getAvatarColor, formatRelativeTime, formatExactDate, useAutoRefresh, formatCurrency } from '../utils'
import { api } from '../api'
import TransactionModal from './TransactionModal'
import DescriptionModal from './DescriptionModal'
import PhotoLightbox from './PhotoLightbox'
import {
  HiOutlineArrowLeft,
  HiOutlinePhone,
  HiOutlinePlusCircle,
  HiOutlineMinusCircle,
  HiOutlinePhoto,
  HiOutlineArrowRight,
  HiOutlinePencilSquare
} from 'react-icons/hi2'

export default function CustomerDetail() {
  useAutoRefresh()
  const { id } = useParams()
  const navigate = useNavigate()
  const [customer, setCustomer] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [showTxModal, setShowTxModal] = useState(false)
  const [txType, setTxType] = useState('add')
  const [lightboxPhoto, setLightboxPhoto] = useState(null)
  const [descModalTx, setDescModalTx] = useState(null)
  const [showDateId, setShowDateId] = useState(null)
  const [editing, setEditing] = useState(false)
  const [editForm, setEditForm] = useState({ name: '', nickname: '', phone: '' })
  const [saving, setSaving] = useState(false)
  const [editError, setEditError] = useState('')
  const limit = 5

  useEffect(() => {
    loadAll()
  }, [id, page])

  async function loadAll() {
    setLoading(true)
    try {
      const [customerResult, txResult] = await Promise.all([
        api.customers.get(parseInt(id)),
        api.transactions.list(parseInt(id), page, limit)
      ])
      setCustomer(customerResult.customer)
      setTransactions(txResult.transactions || [])
      setTotal(txResult.total || 0)
    } catch (err) {
      console.error('Failed to load customer detail:', err)
    } finally {
      setLoading(false)
    }
  }

  async function handleTransaction(data) {
    const result = await api.transactions.create(data)
    if (result.success) {
      setShowTxModal(false)
      loadAll()
    }
    return result
  }

  async function handleViewPhoto(txId) {
    const result = await api.transactions.getPhoto(txId)
    if (result.photo) {
      setLightboxPhoto(result.photo)
    }
  }

  function startEditing() {
    setEditForm({ name: customer.name, nickname: customer.nickname || '', phone: customer.phone })
    setEditing(true)
    setEditError('')
  }

  function cancelEditing() {
    setEditing(false)
    setEditError('')
  }

  async function saveCustomer() {
    if (!editForm.name.trim()) {
      setEditError('El nombre es obligatorio')
      return
    }
    if (!editForm.phone.trim()) {
      setEditError('El teléfono es obligatorio')
      return
    }
    if (editForm.phone.replace(/\D/g, '').length > 10) {
      setEditError('El teléfono debe tener máximo 10 dígitos')
      return
    }

    setSaving(true)
    setEditError('')
    try {
      const result = await api.customers.update(parseInt(id), editForm)
      if (result.success) {
        setCustomer({ ...customer, ...editForm })
        setEditing(false)
      } else {
        setEditError(result.error || 'Error al guardar')
      }
    } catch {
      setEditError('Error de conexión')
    } finally {
      setSaving(false)
    }
  }

  function handleDescriptionSaved(txId, newDesc) {
    setTransactions(prev => prev.map(tx =>
      tx.id === txId ? { ...tx, description: newDesc } : tx
    ))
    setDescModalTx(null)
  }

  const totalPages = Math.ceil(total / limit)

  return (
    <div className="page-container">
      <button className="btn btn-link text-decoration-none text-secondary mb-3 px-0" onClick={() => navigate('/customers')}>
        <HiOutlineArrowLeft size={16} /> Volver a Clientes
      </button>

      <div className="customer-detail-header">
        {!customer ? (
          <div className="d-flex align-items-center gap-4 flex-fill">
            <div className="customer-avatar-large" style={{ background: '#e5e7eb' }} />
            <div className="flex-fill" style={{ lineHeight: 2 }}>
              <div className="skeleton-text" style={{ width: '180px', height: '1.5rem', borderRadius: '6px', background: 'var(--color-bg)' }} />
              <div className="skeleton-text mt-2" style={{ width: '120px', height: '1rem', borderRadius: '6px', background: 'var(--color-bg)' }} />
              <div className="skeleton-text mt-1" style={{ width: '140px', height: '1rem', borderRadius: '6px', background: 'var(--color-bg)' }} />
            </div>
            <div className="balance-card">
              <div className="skeleton-text" style={{ width: '100px', height: '2.5rem', borderRadius: '8px', background: 'var(--color-bg)' }} />
            </div>
          </div>
        ) : editing ? (
          <div className="d-flex align-items-start gap-4 flex-fill">
            <div className="customer-avatar-large" style={{ background: getAvatarColor(customer.name) }}>
              {customer.name.charAt(0).toUpperCase()}
            </div>
            <div className="flex-fill">
              <div className="mb-2">
                <label className="form-label small mb-1">Nombre</label>
                <input
                  type="text"
                  className="form-control"
                  value={editForm.name}
                  onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                  autoFocus
                  disabled={saving}
                />
              </div>
              <div className="mb-2">
                <label className="form-label small mb-1">Apodo</label>
                <input
                  type="text"
                  className="form-control"
                  value={editForm.nickname}
                  onChange={e => setEditForm({ ...editForm, nickname: e.target.value })}
                  disabled={saving}
                />
              </div>
              <div className="mb-2">
                <label className="form-label small mb-1">Teléfono</label>
                <input
                  type="text"
                  className="form-control"
                  value={editForm.phone}
                  onChange={e => setEditForm({ ...editForm, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                  maxLength={10}
                  disabled={saving}
                />
              </div>
              {editError && <p className="text-danger small mb-0 mt-1">{editError}</p>}
              <div className="d-flex gap-2 mt-2">
                <button className="btn btn-sm btn-success" onClick={saveCustomer} disabled={saving}>
                  {saving ? (
                    <><span className="spinner-border spinner-border-sm me-1" role="status" /> Guardando...</>
                  ) : (
                    'Guardar'
                  )}
                </button>
                <button className="btn btn-sm btn-secondary" onClick={cancelEditing} disabled={saving}>
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="d-flex align-items-center gap-4">
              <div className="customer-avatar-large" style={{ background: getAvatarColor(customer.name) }}>
                {customer.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="d-flex align-items-center gap-2">
                  <h2 className="mb-0">{customer.name}</h2>
                  <button className="btn btn-sm btn-outline-secondary p-1 lh-1" onClick={startEditing} title="Editar información">
                    <HiOutlinePencilSquare size={14} />
                  </button>
                </div>
                {customer.nickname && (
                  <p className="text-muted mb-1 mt-1">"{customer.nickname}"</p>
                )}
                <p className="text-muted mb-0"><HiOutlinePhone size={14} /> {customer.phone}</p>
              </div>
            </div>

            <div className="balance-card">
              <span className="balance-label">Saldo Actual</span>
              <AnimatedNumber
                value={customer.balance}
                prefix="$"
                className={`balance-big ${customer.balance >= 0 ? 'text-success' : 'text-danger'}`}
              />

            </div>
          </>
        )}
      </div>

      {customer && (
        <div className="d-flex gap-2 mb-4">
          <button
            className="btn btn-success btn-lg flex-fill"
            onClick={() => { setTxType('add'); setShowTxModal(true) }}
          >
            <HiOutlinePlusCircle size={20} /> Agregar Crédito
          </button>
          <button
            className="btn btn-danger btn-lg flex-fill"
            onClick={() => { setTxType('decrement'); setShowTxModal(true) }}
          >
            <HiOutlineMinusCircle size={20} /> Restar Crédito
          </button>
        </div>
      )}

      {customer && (
        <div className="card">
        <div className="card-header">
          <h5 className="mb-0">Historial de Transacciones</h5>
        </div>
        <div className="card-body p-0">
          {loading ? (
            <div className="text-center py-4">
              <div className="spinner-border spinner-border-sm text-danger" role="status" />
            </div>
          ) : transactions.length === 0 ? (
            <div className="empty-state py-4">
              <p className="text-muted mb-0">No hay transacciones registradas</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover mb-0">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Tipo</th>
                    <th>Monto</th>
                    <th>Descripción</th>
                    <th>Foto</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map(tx => (
                    <tr key={tx.id}>
                      <td className="small text-muted" title={formatExactDate(tx.createdAt)} data-label="Fecha"
                        onClick={() => setShowDateId(showDateId === tx.id ? null : tx.id)}
                        style={{ cursor: 'pointer' }}>
                        {showDateId === tx.id ? formatExactDate(tx.createdAt) : formatRelativeTime(tx.createdAt)}
                      </td>
                      <td data-label="Tipo">
                        <span className={`badge ${tx.type === 'add' ? 'bg-success' : 'bg-danger'}`}>
                          {tx.type === 'add' ? 'Agregado' : 'Restado'}
                        </span>
                      </td>
                      <td className={tx.type === 'add' ? 'text-success fw-medium' : 'text-danger fw-medium'} data-label="Monto">
                        {tx.type === 'add' ? '+' : '-'}{formatCurrency(tx.amount)}
                      </td>
                      <td className="desc-cell" onClick={() => setDescModalTx(tx)} data-label="Descripción">
                        <div className="desc-wrapper">
                          <span className="desc-text">{tx.description}</span>
                          <HiOutlinePencilSquare size={12} className="text-muted flex-shrink-0 desc-icon" style={{ opacity: 0.65 }} />
                        </div>
                      </td>
                      <td data-label="Foto">
                        {tx.hasPhoto ? (
                          <button
                            className="btn btn-sm btn-outline-secondary"
                            onClick={() => handleViewPhoto(tx.id)}
                          >
                            <HiOutlinePhoto size={14} /> Ver
                          </button>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      )}

      {totalPages > 1 && (
        <div className="d-flex justify-content-center align-items-center gap-2 mt-3">
          <button
            className="btn btn-sm btn-outline-secondary"
            disabled={page <= 1}
            onClick={() => setPage(p => p - 1)}
          >
            <HiOutlineArrowLeft size={14} /> Anterior
          </button>
          <span className="small text-muted">
            Página {page} de {totalPages}
          </span>
          <button
            className="btn btn-sm btn-outline-secondary"
            disabled={page >= totalPages}
            onClick={() => setPage(p => p + 1)}
          >
            Siguiente <HiOutlineArrowRight size={14} />
          </button>
        </div>
      )}

      {customer && showTxModal && (
        <TransactionModal
          customer={customer}
          type={txType}
          onClose={() => setShowTxModal(false)}
          onSave={handleTransaction}
        />
      )}

      {lightboxPhoto && (
        <PhotoLightbox
          photo={lightboxPhoto}
          onClose={() => setLightboxPhoto(null)}
        />
      )}

      {descModalTx && (
        <DescriptionModal
          transaction={descModalTx}
          onClose={() => setDescModalTx(null)}
          onSave={(newDesc) => handleDescriptionSaved(descModalTx.id, newDesc)}
        />
      )}
    </div>
  )
}
