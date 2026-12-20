import { useEffect, useState } from 'react'
import InquiryDetailPanel from './InquiryDetailPanel.jsx'
import { getInquiry } from '../services/api'

export default function DetailsModal({ id, onClose, onChanged, onDeleted }) {
  const [inquiry, setInquiry] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => { getInquiry(id).then(setInquiry).catch((e) => setError(e.message)) }, [id])
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label="Inquiry details">
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        {error ? <p className="alert warn">{error}</p> : !inquiry ? <div className="center-pad"><span className="spinner dark" /></div> : (
          <InquiryDetailPanel inquiry={inquiry} onClose={onClose}
            onChange={(u) => { setInquiry(u); onChanged?.(u) }}
            onDeleted={(i) => { onDeleted?.(i); onClose() }} />
        )}
      </div>
    </div>
  )
}
