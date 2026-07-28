import React, { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { debounce, getAvatarColor, formatCurrency } from '../utils'
import { api } from '../api'
import {
  HiOutlinePlusCircle,
  HiOutlineMagnifyingGlass,
  HiOutlineXMark,
  HiOutlineUsers,
  HiOutlinePhone,
  HiOutlineArrowLeft,
  HiOutlineArrowRight
} from 'react-icons/hi2'

export default function CustomerList() {
  const isFirstRender = useRef(true)
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [searchQuery, setSearchQuery] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [newCustomer, setNewCustomer] = useState({ name: '', nickname: '', phone: '' })
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const limit = 10
  const navigate = useNavigate()

  useEffect(() => {
    if (!searchQuery) {
      loadCustomers()
    }
  }, [page, searchQuery])

  const debouncedSearch = useCallback(
    debounce(async (query) => {
      if (query) {
        const result = await api.customers.search(query)
        setCustomers(result.customers || [])
      } else {
        setPage(1)
        loadCustomers()
      }
    }, 300),
    []
  )

  useEffect(() => {
    // Skip on initial mount — page/query effect already loaded data
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    if (searchQuery) {
      setPage(1)
      debouncedSearch(searchQuery)
    }
  }, [searchQuery])

  async function loadCustomers() {
    setLoading(true)
    try {
      const result = await api.customers.list(page, limit)
      setCustomers(result.customers || [])
      setTotal(result.total || 0)
    } catch (err) {
      console.error('Failed to load customers:', err)
    } finally {
      setLoading(false)
    }
  }

  const totalPages = Math.ceil(total / limit)

  async function handleAddCustomer() {
    if (!newCustomer.name.trim() || !newCustomer.phone.trim()) {
      setFormError('Nombre y teléfono son obligatorios')
      return
    }
    setSaving(true)
    setFormError('')
    try {
      const result = await api.customers.create(newCustomer)
      if (result.success) {
        setShowAddModal(false)
        setNewCustomer({ name: '', nickname: '', phone: '' })
        loadCustomers()
      } else {
        setFormError(result.error || 'Error al crear cliente')
      }
    } catch {
      setFormError('Error de conexión')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2 className="page-title">Clientes</h2>
          <p className="page-subtitle">{total} cliente{total !== 1 ? 's' : ''} registrado{total !== 1 ? 's' : ''}</p>
        </div>
        <button className="btn btn-danger" onClick={() => setShowAddModal(true)}>
          <HiOutlinePlusCircle size={18} /> Nuevo Cliente
        </button>
      </div>

      <div className="search-bar mb-4">
        <div className="input-group">
          <span className="input-group-text bg-white border-end-0">
            <HiOutlineMagnifyingGlass size={16} />
          </span>
          <input
            type="text"
            className="form-control border-start-0"
            placeholder="Buscar por nombre, apodo o teléfono..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              className="btn btn-outline-secondary"
              onClick={() => setSearchQuery('')}
            >
              <HiOutlineXMark size={16} />
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-danger" role="status" />
        </div>
      ) : customers.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon"><HiOutlineUsers size={40} /></div>
          <h5>No hay clientes aún</h5>
          <p className="text-muted">Agrega tu primer cliente para comenzar</p>
          <button className="btn btn-danger" onClick={() => setShowAddModal(true)}>
            <HiOutlinePlusCircle size={18} /> Agregar Cliente
          </button>
        </div>
      ) : (
        <>
          <div className="customer-cards">
            {customers.map(customer => (
              <div
                key={customer.id}
                className="customer-card"
                onClick={() => navigate(`/customers/${customer.id}`)}
              >
                <div className="customer-avatar" style={{ background: getAvatarColor(customer.name) }}>
                  {customer.name.charAt(0).toUpperCase()}
                </div>
                <div className="customer-info">
                  <h6 className="customer-name">{customer.name}</h6>
                  {customer.nickname && (
                    <span className="customer-nickname">"{customer.nickname}"</span>
                  )}
                  <span className="customer-phone"><HiOutlinePhone size={12} /> {customer.phone}</span>
                </div>
                <div className="customer-balance">
                  <span className={`balance-amount ${customer.balance >= 0 ? 'text-success' : 'text-danger'}`}>
                    {formatCurrency(customer.balance)}
                  </span>
                  <span className="balance-label">Saldo</span>
                </div>
                <div className="customer-arrow"><HiOutlineArrowRight size={16} /></div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <nav className="pagination-nav">
              <div className="pagination-info">
                Página {page} de {totalPages}
              </div>
              <div className="btn-group">
                <button
                  className="btn btn-outline-secondary"
                  disabled={page <= 1}
                  onClick={() => setPage(p => p - 1)}
                >
                  <HiOutlineArrowLeft size={14} /> Anterior
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter(p => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
                  .map((p, idx, arr) => (
                    <React.Fragment key={p}>
                      {idx > 0 && arr[idx - 1] !== p - 1 && (
                        <button className="btn btn-outline-secondary" disabled>...</button>
                      )}
                      <button
                        className={`btn ${p === page ? 'btn-danger' : 'btn-outline-secondary'}`}
                        onClick={() => setPage(p)}
                      >
                        {p}
                      </button>
                    </React.Fragment>
                  ))}
                <button
                  className="btn btn-outline-secondary"
                  disabled={page >= totalPages}
                  onClick={() => setPage(p => p + 1)}
                >
                  Siguiente <HiOutlineArrowRight size={14} />
                </button>
              </div>
            </nav>
          )}
        </>
      )}

      {/* Add Customer Modal */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h5 className="modal-title">Nuevo Cliente</h5>
              <button className="btn-close" onClick={() => setShowAddModal(false)} />
            </div>
            <div className="modal-body">
              <div className="mb-3">
                <label className="form-label">Nombre <span className="text-danger">*</span></label>
                <input
                  type="text"
                  className="form-control"
                  value={newCustomer.name}
                  onChange={e => setNewCustomer({ ...newCustomer, name: e.target.value })}
                  placeholder="Nombre completo"
                  autoFocus
                />
              </div>
              <div className="mb-3">
                <label className="form-label">Apodo</label>
                <input
                  type="text"
                  className="form-control"
                  value={newCustomer.nickname}
                  onChange={e => setNewCustomer({ ...newCustomer, nickname: e.target.value })}
                  placeholder="Apodo o sobrenombre"
                />
              </div>
              <div className="mb-3">
                <label className="form-label">Teléfono <span className="text-danger">*</span></label>
                <input
                  type="text"
                  className="form-control"
                  value={newCustomer.phone}
                  onChange={e => setNewCustomer({ ...newCustomer, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                  placeholder="Número de teléfono (10 dígitos)"
                  maxLength={10}
                />
              </div>
              {formError && <p className="text-danger small">{formError}</p>}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAddModal(false)}>
                Cancelar
              </button>
              <button
                className="btn btn-danger"
                onClick={handleAddCustomer}
                disabled={saving}
              >
                {saving ? 'Guardando...' : 'Guardar Cliente'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
