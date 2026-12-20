import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { getHealth } from '../services/api'

const NAV = [
  { to: '/', label: 'Submit Inquiry', icon: '✉️', end: true },
  { to: '/dashboard', label: 'Dashboard', icon: '📊' },
  { to: '/inbox', label: 'Inquiry Inbox', icon: '📥' },
]

export default function Layout() {
  const [health, setHealth] = useState(null)
  useEffect(() => { getHealth().then(setHealth).catch(() => setHealth({ offline: true })) }, [])
  const banner = health?.offline ? 'Backend is not reachable. Start it with: python app.py (port 5000).'
    : health && !health.ai_configured ? 'Gemini API key is missing - inquiries will be saved as "Needs Manual Review". Add GEMINI_API_KEY to backend/.env and restart the backend.' : ''
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-logo">📬</span><div><b>Smart Support</b><small>Lead Triage Hub</small></div></div>
        <nav>
          <span className="nav-title">Menu</span>
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
              <span>{n.icon}</span>{n.label}
            </NavLink>
          ))}
        </nav>
        <div className="side-foot">AI-powered by Google Gemini Flash</div>
      </aside>

      <header className="mobile-top"><span className="brand-logo">📬</span><b>Smart Support Hub</b></header>
      <main className="content">{banner && <div className="setup-banner">⚠ {banner}</div>}<Outlet /></main>

      <nav className="bottom-nav" aria-label="Mobile navigation">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => 'bn-link' + (isActive ? ' active' : '')}>
            <span>{n.icon}</span>{n.label.replace('Inquiry ', '')}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
