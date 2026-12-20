import { useState } from 'react'
import { Avatar, CategoryBadge, StatusBadge, UrgencyBadge } from './Badges.jsx'
import ConfirmDialog from './ConfirmDialog.jsx'
import { useToast } from './Toast.jsx'
import { deleteInquiry, retryAi, updateStatus } from '../services/api'
import { aiErrorText, fmtDate, STATUSES } from '../utils/format'

/** Chat-style detail view: customer message, AI analysis, editable suggested reply, status actions. */
export default function InquiryDetailPanel({ inquiry, onChange, onDeleted, onClose }) {
  const toast = useToast()
  const [reply, setReply] = useState(inquiry.suggested_reply)
  const [busy, setBusy] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const i = inquiry

  const setStatus = async (s) => {
    if (s === i.status) return
    setBusy('status')
    try { const u = await updateStatus(i.id, s); onChange(u); toast(`Marked as ${s}`, 'success') }
    catch (e) { toast(e.message, 'error') } finally { setBusy('') }
  }
  const rerun = async () => {
    setBusy('ai')
    try { const u = await retryAi(i.id); onChange(u); setReply(u.suggested_reply); toast('AI triage completed', 'success') }
    catch (e) { toast(e.message, 'warning') } finally { setBusy('') }
  }
  const remove = async () => {
    setBusy('del')
    try { await deleteInquiry(i.id); toast('Inquiry deleted', 'success'); onDeleted?.(i.id) }
    catch (e) { toast(e.message, 'error'); setBusy(''); setConfirmDelete(false) }
  }
  const copy = async () => { try { await navigator.clipboard.writeText(reply); toast('Reply copied to clipboard', 'success') } catch { toast('Copy failed', 'error') } }

  return (
    <div className="detail">
      <div className="detail-head">
        <span className="detail-icon">💬</span>
        <h2>Customer Inquiry <small>#{i.id}</small></h2>
        {onClose && <button className="icon-btn" onClick={onClose} aria-label="Close">✕</button>}
      </div>

      <div className="detail-person">
        <Avatar name={i.customer_name} size={52} />
        <div><b>{i.customer_name}</b><span>{i.contact}</span><small>Received {fmtDate(i.created_at)}</small></div>
      </div>

      <div className="meta-grid">
        <div><small>Category</small><CategoryBadge value={i.category} /></div>
        <div><small>Urgency</small><UrgencyBadge value={i.urgency} /></div>
        <div><small>Status</small><StatusBadge value={i.status} /></div>
        <div><small>AI processing</small><span className={`badge ${i.ai_processing_status === 'fallback' ? 'cat-needs-manual-review' : 'st-resolved'}`}>{i.ai_processing_status === 'fallback' ? 'Fallback' : 'AI success'}</span></div>
      </div>

      {i.needs_manual_review && (
        <div className="alert warn">
          <b>⚠ Needs manual review.</b> {aiErrorText(i.ai_error)}.
          <button className="btn small" onClick={rerun} disabled={busy === 'ai'}>{busy === 'ai' ? 'Retrying…' : '↻ Retry AI triage'}</button>
        </div>
      )}

      <div className="chat">
        <div className="bubble in"><small>{i.customer_name} · Customer message</small>{i.message}</div>
        <div className="bubble ai"><small>✨ AI summary</small>{i.summary}</div>
        <div className="bubble out">
          <small>Suggested reply (editable)</small>
          <textarea value={reply} onChange={(e) => setReply(e.target.value)} rows={3} aria-label="Suggested reply" />
          <div className="bubble-actions"><button className="btn small" onClick={copy}>📋 Copy reply</button></div>
        </div>
      </div>

      <div className="detail-actions">
        <div className="seg" role="group" aria-label="Update status">
          {STATUSES.map((s) => (
            <button key={s} className={i.status === s ? 'on' : ''} onClick={() => setStatus(s)} disabled={busy === 'status'}>{s}</button>
          ))}
        </div>
        <button className="btn ghost danger-text" onClick={() => setConfirmDelete(true)}>🗑 Delete</button>
      </div>

      {confirmDelete && (
        <ConfirmDialog title="Delete this inquiry?" message={`Inquiry #${i.id} from ${i.customer_name} will be permanently removed.`}
          confirmLabel="Delete" danger busy={busy === 'del'} onConfirm={remove} onCancel={() => setConfirmDelete(false)} />
      )}
    </div>
  )
}
