export const fmtDate = (iso) =>
  new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export const fmtShort = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })

export const timeAgo = (iso) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d ago`
  return fmtShort(iso)
}

export const initials = (name) => name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()

export const CATEGORIES = ['Sales', 'Support', 'Appointment', 'Billing', 'Spam', 'Needs Manual Review']
export const URGENCIES = ['Low', 'Medium', 'High']
export const STATUSES = ['New', 'Reviewed', 'Resolved']

export const AI_ERRORS = {
  NO_API_KEY: 'Gemini API key is missing in backend/.env',
  INVALID_API_KEY: 'Gemini API key is invalid',
  RATE_LIMIT: 'Gemini rate limit reached - try again in a minute',
  TIMEOUT: 'Gemini took too long to respond',
  NETWORK_ERROR: 'Could not reach Gemini (network problem)',
  SERVICE_UNAVAILABLE: 'Gemini service is unavailable right now',
  MALFORMED_JSON: 'AI returned invalid JSON',
  AI_UNAVAILABLE: 'AI request failed (check model name / key)',
}
export const aiErrorText = (c) => AI_ERRORS[c] || (c ? c.replace(/_/g, ' ').toLowerCase() : 'AI could not classify this inquiry')
