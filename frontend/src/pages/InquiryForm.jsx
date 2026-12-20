import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { createInquiry } from '../services/api'
import { useToast } from '../components/Toast.jsx'
import { CategoryBadge, UrgencyBadge } from '../components/Badges.jsx'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/
const PHONE_RE = /^\+?[0-9]{10,15}$/
const SAMPLES = [
  { label: '💰 Sales', customer_name: 'Rohan Mehta', email: 'rohan@acme.example', phone: '', message: 'Hi, we are a 50-person company and want a quote for your enterprise plan. Can someone arrange a demo this week?' },
  { label: '🚨 Urgent bug', customer_name: 'Anita Desai', email: '', phone: '+919820011223', message: 'URGENT: our checkout page has been down for 2 hours and we are losing orders. Please fix this immediately!' },
  { label: '🧾 Billing', customer_name: 'Meera Nair', email: 'meera@shop.example', phone: '', message: 'I was charged twice for my November subscription. Please refund the duplicate payment of Rs 1,499.' },
  { label: '📅 Appointment', customer_name: 'Karan Singh', email: 'karan@mail.example', phone: '', message: 'Could I book an appointment for Thursday afternoon to discuss my account setup?' },
  { label: '🗑 Spam', customer_name: 'Win Big', email: 'promo@lucky.example', phone: '', message: 'CONGRATULATIONS!!! You won $1,000,000. Click http://free-money.example now to claim your prize!!!' },
]
const EMPTY = { customer_name: '', email: '', phone: '', message: '' }

export default function InquiryForm() {
  const toast = useToast()
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const lock = useRef(false) // blocks accidental double submits

  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); if (errors[k]) setErrors({ ...errors, [k]: '' }) }

  const validate = () => {
    const e = {}
    const phone = form.phone.replace(/[\s\-()]/g, '')
    if (form.customer_name.trim().length < 2) e.customer_name = 'Please enter your name (at least 2 characters).'
    if (!form.email.trim() && !phone) e.contact = 'Provide an email address or a mobile number.'
    if (form.email.trim() && !EMAIL_RE.test(form.email.trim())) e.email = 'Enter a valid email address.'
    if (phone && !PHONE_RE.test(phone)) e.phone = 'Enter a valid mobile number (10-15 digits, optional +country code).'
    if (form.message.trim().length < 10) e.message = 'Please describe your inquiry (at least 10 characters).'
    return e
  }

  const submit = async (ev) => {
    ev.preventDefault()
    if (lock.current) return
    const e = validate()
    setErrors(e)
    if (Object.keys(e).length) { toast('Please fix the highlighted fields', 'warning'); return }
    lock.current = true; setLoading(true)
    try {
      const res = await createInquiry(form)
      setResult(res.data); setForm(EMPTY)
      toast(res.data.ai_processing_status === 'fallback' ? 'Saved - flagged for manual review' : 'Inquiry submitted and triaged by AI', res.data.ai_processing_status === 'fallback' ? 'warning' : 'success')
    } catch (err) {
      setErrors({ ...err.fields }); toast(err.message, 'error')
    } finally { lock.current = false; setLoading(false) }
  }

  const field = (k, label, props) => (
    <div className={`field ${errors[k] ? 'invalid' : ''}`}>
      <label htmlFor={k}>{label}</label>
      <input id={k} value={form[k]} onChange={set(k)} aria-invalid={!!errors[k]} {...props} />
      {errors[k] && <small className="err" role="alert">{errors[k]}</small>}
    </div>
  )

  return (
    <div className="page">
      <div className="form-card">
        <aside className="form-aside">
          <h1>Get in touch with our support team</h1>
          <p>Tell us how we can help. Our AI assistant instantly categorises your inquiry so the right person replies faster.</p>
          <ul>
            <li>⚡ Instant AI triage &amp; priority</li>
            <li>🔒 Your details are stored securely</li>
            <li>📬 A team member will reply soon</li>
          </ul>
          <div className="aside-foot"><span>✉ support@yourcompany.example</span><span>☎ +91 00000 00000</span></div>
        </aside>

        <section className="form-main">
          {result ? (
            <div className="success">
              <div className="success-icon">✓</div>
              <h2>Thank you, we have received your inquiry!</h2>
              <p className="muted">Reference <b>#{result.id}</b>. Here is how our AI triaged it:</p>
              <div className="result-box">
                <div className="row"><CategoryBadge value={result.category} /><UrgencyBadge value={result.urgency} /></div>
                <small>Summary</small><p>{result.summary}</p>
                <small>Suggested reply</small><p>{result.suggested_reply}</p>
                {result.needs_manual_review && <div className="alert warn">AI was unavailable, so this inquiry is marked for manual review. It is safely saved.</div>}
              </div>
              <div className="row gap">
                <button className="btn primary" onClick={() => setResult(null)}>Submit another</button>
                <Link className="btn ghost" to="/dashboard">View dashboard →</Link>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              <h2>Contact information</h2>
              {field('customer_name', 'Full name *', { placeholder: 'e.g. Priya Sharma', autoComplete: 'name', maxLength: 100 })}
              <div className="grid2">
                {field('email', 'Email address', { type: 'email', placeholder: 'you@example.com', autoComplete: 'email' })}
                {field('phone', 'Mobile number', { type: 'tel', placeholder: '+91 98765 43210', autoComplete: 'tel' })}
              </div>
              {errors.contact && <small className="err" role="alert">{errors.contact}</small>}
              <p className="hint">Provide at least one: email or mobile number.</p>

              <h2>How can we help you?</h2>
              <div className={`field ${errors.message ? 'invalid' : ''}`}>
                <label htmlFor="message">Your message *</label>
                <textarea id="message" rows={6} maxLength={3000} placeholder="Describe your inquiry…" value={form.message} onChange={set('message')} aria-invalid={!!errors.message} />
                <div className="between">{errors.message ? <small className="err" role="alert">{errors.message}</small> : <span />}<small className="muted">{form.message.length}/3000</small></div>
              </div>

              <div className="samples"><span>Try a sample:</span>
                {SAMPLES.map((s) => <button type="button" key={s.label} className="chip" onClick={() => { setForm({ customer_name: s.customer_name, email: s.email, phone: s.phone, message: s.message }); setErrors({}) }}>{s.label}</button>)}
              </div>
              <button className="btn primary block" type="submit" disabled={loading}>
                {loading ? <><span className="spinner" /> AI is analysing your message…</> : 'Submit inquiry'}
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  )
}
