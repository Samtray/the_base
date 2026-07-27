import React, { useEffect } from 'react'
import { HiOutlineXMark } from 'react-icons/hi2'

export default function PhotoLightbox({ photo, onClose }) {
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div className="lightbox-overlay" onClick={onClose}>
      <div className="lightbox-content" onClick={e => e.stopPropagation()}>
        <button className="lightbox-close" onClick={onClose}>
          <HiOutlineXMark size={24} />
        </button>
        <img src={photo} alt="Trade-in item" className="lightbox-image" />
      </div>
    </div>
  )
}
