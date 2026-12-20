export default function StatCard({ label, value, icon, tone = 'blue', hint, onClick, loading }) {
  return (
    <button className={`stat-card tone-${tone}`} onClick={onClick} disabled={!onClick}>
      <span className="stat-icon">{icon}</span>
      <span className="stat-body">
        <span className="stat-label">{label}</span>
        <b className="stat-value">{loading ? <i className="skeleton" /> : value}</b>
        {hint && <small>{hint}</small>}
      </span>
    </button>
  )
}
