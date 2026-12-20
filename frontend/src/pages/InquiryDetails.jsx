import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import InquiryDetailPanel from '../components/InquiryDetailPanel.jsx'
import { getInquiry } from '../services/api'

/** Full-page version of the inquiry detail (shareable URL: /inbox/:id). */
export default function InquiryDetails() {
  const { id } = useParams()
  const nav = useNavigate()
  const [inquiry, setInquiry] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => { getInquiry(id).then(setInquiry).catch((e) => setError(e.message)) }, [id])

  return (
    <div className="page narrow">
      <Link to="/inbox" className="back">← Back to inbox</Link>
      <div className="card">
        {error ? <div className="alert warn">{error}</div> : !inquiry ? <div className="center-pad"><span className="spinner dark" /></div> :
          <InquiryDetailPanel inquiry={inquiry} onChange={setInquiry} onDeleted={() => nav('/inbox')} />}
      </div>
    </div>
  )
}
