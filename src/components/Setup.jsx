import React, { useState, useRef, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { HiOutlineArrowLeft, HiOutlineEye, HiOutlineEyeSlash } from 'react-icons/hi2'

export default function Setup() {
  const [step, setStep] = useState('create') // 'create' | 'confirm'
  const [pin, setPin] = useState(['', '', '', '', '', ''])
  const [confirmPin, setConfirmPin] = useState(['', '', '', '', '', ''])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPin, setShowPin] = useState(false)
  const inputRefs = useRef([])
  const handleConfirmRef = useRef(null)
  const { setup } = useAuth()
  handleConfirmRef.current = handleConfirm

  useEffect(() => {
    inputRefs.current[0]?.focus()
  }, [step])

  function handleChange(index, value, isConfirm = false) {
    if (value.length > 1) return
    const arr = isConfirm ? confirmPin : pin
    const setter = isConfirm ? setConfirmPin : setPin
    const newArr = [...arr]
    newArr[index] = value
    setter(newArr)
    setError('')

    if (value && index < 5) {
      // Confirm inputs use ref indices 6-11 (index + 6), so next is index + 7
      // Create inputs use ref indices 0-5, so next is index + 1
      const refIndex = isConfirm ? index + 7 : index + 1
      inputRefs.current[refIndex]?.focus()
    }

    if (index === 5 && value) {
      if (isConfirm) {
        setTimeout(() => handleConfirmRef.current(), 100)
      } else {
        setTimeout(() => {
          setStep('confirm')
        }, 200)
      }
    }
  }

  function handleKeyDown(index, e, isConfirm = false) {
    if (e.key === 'Backspace' && !(isConfirm ? confirmPin[index] : pin[index]) && index > 0) {
      // Confirm inputs: ref = index + 6, previous input ref = index + 5
      // Create inputs: ref = index, previous input ref = index - 1
      const targetRef = isConfirm ? index + 5 : index - 1
      inputRefs.current[targetRef]?.focus()
    }
    if (e.key === 'Enter') {
      if (isConfirm) handleConfirm()
      else setStep('confirm')
    }
  }

  function handlePaste(e) {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    const isConfirm = step === 'confirm'
    const arr = isConfirm ? [...confirmPin] : [...pin]
    const setter = isConfirm ? setConfirmPin : setPin
    
    for (let i = 0; i < pasted.length && i < 6; i++) {
      arr[i] = pasted[i]
    }
    setter(arr)
    
    if (pasted.length === 6) {
      inputRefs.current[isConfirm ? 11 : 5]?.focus()
      if (isConfirm) setTimeout(() => handleConfirmRef.current(), 100)
      else setTimeout(() => setStep('confirm'), 200)
    }
  }

  async function handleConfirm() {
    const pinStr = pin.join('')
    const confirmStr = confirmPin.join('')

    if (pinStr.length < 4) {
      setError('El PIN debe tener al menos 4 dígitos')
      return
    }

    if (pinStr !== confirmStr) {
      setError('Los PIN no coinciden')
      setConfirmPin(['', '', '', '', '', ''])
      inputRefs.current[6]?.focus()
      return
    }

    setLoading(true)
    setError('')

    try {
      const result = await setup(pinStr)
      if (!result.success) {
        setError(result.error || 'Error al configurar')
      }
    } catch {
      setError('Error de conexión')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="auth-logo">
          <img src="./TheBaseLogo.jpg" alt="The Base" className="auth-logo-img" />
          <h1 className="auth-title">The Base</h1>
          <p className="auth-subtitle">Configuración Inicial</p>
        </div>

        <div className="auth-form">
          <label className="auth-label">
            {step === 'create' ? 'Crea tu PIN de Administrador' : 'Confirma tu PIN'}
          </label>

          <div className="pin-input-group">
            {(step === 'create' ? pin : confirmPin).map((digit, index) => (
              <input
                key={step === 'create' ? index : index + 6}
                ref={el => inputRefs.current[step === 'create' ? index : index + 6] = el}
                type={showPin ? 'text' : 'password'}
                maxLength={1}
                value={digit}
                onChange={e => handleChange(index, e.target.value, step === 'confirm')}
                onKeyDown={e => handleKeyDown(index, e, step === 'confirm')}
                onPaste={handlePaste}
                className={`pin-digit ${error ? 'is-invalid' : ''} ${digit ? 'filled' : ''}`}
                disabled={loading}
                autoComplete="off"
                inputMode="numeric"
              />
            ))}
          </div>

          <button
            type="button"
            className="btn btn-sm btn-link text-secondary pin-toggle-btn mt-1 mb-1"
            onClick={() => setShowPin(!showPin)}
            tabIndex={-1}
            title={showPin ? 'Ocultar PIN' : 'Mostrar PIN'}
          >
            {showPin ? <HiOutlineEyeSlash size={20} /> : <HiOutlineEye size={20} />}
            <span className="small ms-1">{showPin ? 'Ocultar' : 'Mostrar'}</span>
          </button>

          {error && <p className="auth-error mt-2">{error}</p>}

          {step === 'confirm' && (
            <button
              className="btn btn-link text-danger mt-2"
              onClick={() => {
                setStep('create')
                setError('')
                setPin(['', '', '', '', '', ''])
                setConfirmPin(['', '', '', '', '', ''])
              }}
              disabled={loading}
            >
              <HiOutlineArrowLeft size={14} /> Volver a crear PIN
            </button>
          )}

          {step === 'confirm' && (
            <button
              className="btn btn-danger auth-btn mt-3"
              onClick={handleConfirm}
              disabled={loading || confirmPin.join('').length < 4}
            >
              {loading ? (
                <span className="spinner-border spinner-border-sm me-2" role="status" />
              ) : null}
              {loading ? 'Configurando...' : 'Configurar'}
            </button>
          )}

          {step === 'create' && (
            <>
              {pin.join('').length >= 4 ? (
                <button
                  className="btn btn-danger auth-btn mt-3"
                  onClick={() => setStep('confirm')}
                  disabled={loading}
                >
                  Siguiente
                </button>
              ) : (
                <p className="text-muted small mt-3">
                  Ingresa un PIN de 4 a 6 dígitos
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
