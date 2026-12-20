import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import DetailsModal from '../components/DetailsModal.jsx'
import { Avatar, CategoryBadge, StatusBadge, UrgencyBadge } from '../components/Badges.jsx'
import { useToast } from '../components/Toast.jsx'
import { getInquiries, updateStatus } from '../services/api'
import { CATEGORIES, STATUSES, URGENCIES, timeAgo, fmtDate } from '../utils/format'

export default function Inbox() {
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const [rows, setRows] = useState([])
  const [pg, setPg] = useState({ page: 1, pages: 1, total: 0 })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(params.get('q') || '')
  const [openId, setOpenId] = useState(null)

  const f = { status: params.get('status') || '', category: params.get('category') || '', urgency: params.get('urgency') || '',
    sort: params.get('sort') || 'newest', page: Number(params.get('page') || 1), q: params.get('q') || '' }

  const setF = (patch) => {
    const next = { ...f, page: 1, ...patch }
    const p = {}; Object.entries(next).forEach(([k, v]) => { if (v && !(k === 'sort' && v === 'newest') && !(k === 'page' && v === 1)) p[k] = v })
    setParams(p, { replace: true })
  }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getInquiries({ status: f.status, category: f.category, urgency: f.urgency, sort: f.sort, page: f.page, q: f.q, per_page: 10 })
      setRows(res.data); setPg(res.pagination)
    } catch (e) { toast(e.message, 'error') } finally { setLoading(false) }
  }, [f.status, f.category, f.urgency, f.sort, f.page, f.q]) // eslint-disable-line
  useEffect(() => { load() }, [load])

  // debounce search box
  useEffect(() => { const t = setTimeout(() => search !== f.q && setF({ q: search }), 350); return () => clearTimeout(t) }, [search]) // eslint-disable-line

  const quickStatus = async (e, r, s) => {
    e.stopPropagation()
    try { const u = await updateStatus(r.id, s); setRows((l) => l.map((x) => (x.id === u.id ? u : x))); toast(`#${r.id} marked as ${s}`, 'success') }
    catch (err) { toast(err.message, 'error') }
  }
  const active = [f.status, f.category, f.urgency, f.q].some(Boolean)
  const reset = () => { setSearch(''); setParams({}, { replace: true }) }

  return (
    <div className="page">
      <div className="page-head">
        <div><h1>Inquiry Inbox</h1><p className="muted">{pg.total} inquir{pg.total === 1 ? 'y' : 'ies'} found</p></div>
        <Link className="btn primary" to="/">+ New inquiry</Link>
      </div>

      <div className="tabs">
        {['', ...STATUSES].map((s) => <button key={s || 'all'} className={`tab ${f.status === s ? 'active' : ''}`} onClick={() => setF({ status: s })}>{s || 'All'}</button>)}
      </div>

      <div className="card filters">
        <input className="search" type="search" placeholder="🔍 Search name, contact or message…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search inquiries" />
        <select value={f.category} onChange={(e) => setF({ category: e.target.value })} aria-label="Filter by category"><option value="">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        <select value={f.urgency} onChange={(e) => setF({ urgency: e.target.value })} aria-label="Filter by urgency"><option value="">All urgency</option>{URGENCIES.map((c) => <option key={c}>{c}</option>)}</select>
        <select value={f.sort} onChange={(e) => setF({ sort: e.target.value })} aria-label="Sort by date"><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select>
        {active && <button className="btn ghost small" onClick={reset}>✕ Clear</button>}
      </div>

      <div className="card flush">
        {loading && !rows.length ? <div className="center-pad"><span className="spinner dark" /></div> : rows.length === 0 ? (
          <div className="empty"><span>🔎</span><b>{active ? 'No inquiries match these filters' : 'No inquiries yet'}</b>
            <p>{active ? 'Try clearing a filter.' : 'Submit one to get started.'}</p>
            {active ? <button className="btn primary" onClick={reset}>Clear filters</button> : <Link className="btn primary" to="/">Submit inquiry</Link>}</div>
        ) : (<>
          <div className="table-wrap only-desktop"><table className={`table ${loading ? 'dim' : ''}`}>
            <thead><tr><th>ID</th><th>Customer</th><th>Message</th><th>Category</th><th>Urgency</th><th>AI summary &amp; reply</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.id} className="click" onClick={() => setOpenId(r.id)}>
                <td className="muted">#{r.id}</td>
                <td><div className="cust"><Avatar name={r.customer_name} /><div><b>{r.customer_name}</b><small>{r.contact}</small></div></div></td>
                <td className="w220"><div className="clamp">{r.message}</div></td>
                <td><CategoryBadge value={r.category} /></td><td><UrgencyBadge value={r.urgency} /></td>
                <td className="w260"><div className="clamp"><b>{r.summary}</b></div><div className="clamp muted">{r.suggested_reply}</div></td>
                <td onClick={(e) => e.stopPropagation()}>
                  <select className={`status-select st-${r.status.toLowerCase()}`} value={r.status} onChange={(e) => quickStatus(e, r, e.target.value)} aria-label={`Status of inquiry ${r.id}`}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
                </td>
                <td className="muted nowrap" title={fmtDate(r.created_at)}>{timeAgo(r.created_at)}</td>
              </tr>))}</tbody>
          </table></div>

          <div className="only-mobile cards">{rows.map((r) => (
            <div key={r.id} className="m-card" onClick={() => setOpenId(r.id)}>
              <div className="between"><div className="cust"><Avatar name={r.customer_name} /><div><b>{r.customer_name}</b><small>{r.contact}</small></div></div><span className="muted">{timeAgo(r.created_at)}</span></div>
              <div className="row gap wrap"><CategoryBadge value={r.category} /><UrgencyBadge value={r.urgency} /><StatusBadge value={r.status} /></div>
              <p className="clamp2">{r.summary}</p>
              <div className="row gap" onClick={(e) => e.stopPropagation()}>
                {STATUSES.filter((s) => s !== r.status).map((s) => <button key={s} className="btn small ghost" onClick={(e) => quickStatus(e, r, s)}>Mark {s}</button>)}
              </div>
            </div>))}
          </div>

          <div className="pager">
            <span className="muted">Page {pg.page} of {pg.pages}</span>
            <div className="row gap"><button className="btn small ghost" disabled={pg.page <= 1} onClick={() => setF({ page: pg.page - 1 })}>← Prev</button>
              <button className="btn small ghost" disabled={pg.page >= pg.pages} onClick={() => setF({ page: pg.page + 1 })}>Next →</button></div>
          </div>
        </>)}
      </div>
      {openId && <DetailsModal id={openId} onClose={() => setOpenId(null)} onChanged={(u) => setRows((l) => l.map((x) => (x.id === u.id ? u : x)))} onDeleted={load} />}
    </div>
  )
}
