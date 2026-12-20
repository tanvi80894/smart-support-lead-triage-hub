import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import StatCard from '../components/StatCard.jsx'
import TrendChart from '../components/TrendChart.jsx'
import DetailsModal from '../components/DetailsModal.jsx'
import { Avatar, CategoryBadge, StatusBadge, UrgencyBadge } from '../components/Badges.jsx'
import { useToast } from '../components/Toast.jsx'
import { getStats, retryAll } from '../services/api'
import { timeAgo } from '../utils/format'

const CAT_COLORS = { Sales: '#16a34a', Support: '#2563eb', Appointment: '#7c3aed', Billing: '#d97706', Spam: '#6b7280', 'Needs Manual Review': '#dc2626' }

export default function Dashboard() {
  const toast = useToast()
  const nav = useNavigate()
  const [stats, setStats] = useState(null)
  const [openId, setOpenId] = useState(null)
  const load = useCallback(() => getStats().then(setStats).catch((e) => toast(e.message, 'error')), [toast])
  useEffect(() => { load() }, [load])

  const [retrying, setRetrying] = useState(false)
  const retry = async () => {
    setRetrying(true)
    try {
      const r = await retryAll()
      toast(r.fixed ? `AI triage completed for ${r.fixed} inquir${r.fixed > 1 ? 'ies' : 'y'}` : 'AI is still unavailable - check your API key', r.fixed ? 'success' : 'warning')
      load()
    } catch (e) { toast(e.message, 'error') } finally { setRetrying(false) }
  }
  const s = stats
  const maxCat = s ? Math.max(1, ...Object.values(s.by_category)) : 1
  const go = (q) => nav(`/inbox${q}`)

  return (
    <div className="page">
      <div className="page-head">
        <div><h1>Dashboard</h1><p className="muted">Live overview of every customer inquiry and how the AI triaged it.</p></div>
        <div className="row gap"><button className="btn ghost" onClick={load}>⟳ Refresh</button><Link className="btn primary" to="/">+ New inquiry</Link></div>
      </div>

      <div className="stats">
        <StatCard label="Total Inquiries" value={s?.total} icon="📨" tone="navy" loading={!s} onClick={() => go('')} />
        <StatCard label="New" value={s?.new} icon="🆕" tone="blue" loading={!s} onClick={() => go('?status=New')} />
        <StatCard label="Reviewed" value={s?.reviewed} icon="👀" tone="orange" loading={!s} onClick={() => go('?status=Reviewed')} />
        <StatCard label="Resolved" value={s?.resolved} icon="✅" tone="green" loading={!s} onClick={() => go('?status=Resolved')} />
        <StatCard label="High Urgency (open)" value={s?.high_urgency} icon="🔥" tone="red" loading={!s} onClick={() => go('?urgency=High')} />
      </div>

      {s?.manual_review > 0 && (
        <div className="alert warn"><b>⚠ {s.manual_review} open inquir{s.manual_review > 1 ? 'ies need' : 'y needs'} manual review</b> (AI could not triage them).          <span style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}><button className="btn small" onClick={retry} disabled={retrying}>{retrying ? 'Retrying…' : '↻ Retry AI for all'}</button><button className="btn small" onClick={() => go('?category=Needs Manual Review')}>Review</button></span></div>
      )}

      <div className="grid-main">
        <div className="card">
          <div className="card-head"><h3>Inquiry trends</h3><span className="muted">Last 14 days</span></div>
          {s ? <TrendChart data={s.trend} /> : <div className="skeleton block" style={{ height: 240 }} />}
        </div>
        <div className="card">
          <div className="card-head"><h3>By category</h3></div>
          {s ? Object.entries(s.by_category).map(([c, n]) => (
            <button key={c} className="bar-row" onClick={() => go(`?category=${encodeURIComponent(c)}`)}>
              <span>{c}</span><b>{n}</b>
              <i className="bar"><i style={{ width: `${(n / maxCat) * 100}%`, background: CAT_COLORS[c] }} /></i>
            </button>
          )) : <div className="skeleton block" style={{ height: 200 }} />}
        </div>
      </div>

      <div className="card">
        <div className="card-head"><h3>Recent inquiries</h3><Link to="/inbox" className="link">See all →</Link></div>
        {!s ? <div className="skeleton block" style={{ height: 200 }} /> : s.recent.length === 0 ? <Empty /> : (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Customer</th><th>Category</th><th>Urgency</th><th>Summary</th><th>Status</th><th>Received</th></tr></thead>
            <tbody>{s.recent.map((r) => (
              <tr key={r.id} className="click" onClick={() => setOpenId(r.id)}>
                <td><div className="cust"><Avatar name={r.customer_name} /><div><b>{r.customer_name}</b><small>{r.contact}</small></div></div></td>
                <td><CategoryBadge value={r.category} /></td><td><UrgencyBadge value={r.urgency} /></td>
                <td><div className="clamp">{r.summary}</div></td><td><StatusBadge value={r.status} /></td><td className="muted nowrap">{timeAgo(r.created_at)}</td>
              </tr>))}</tbody>
          </table></div>
        )}
      </div>
      {openId && <DetailsModal id={openId} onClose={() => setOpenId(null)} onChanged={load} onDeleted={load} />}
    </div>
  )
}

const Empty = () => <div className="empty"><span>📭</span><b>No inquiries yet</b><p>Submit the first inquiry to see it here.</p><Link className="btn primary" to="/">Submit inquiry</Link></div>
