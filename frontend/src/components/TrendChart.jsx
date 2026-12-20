import { useState } from 'react'
import { fmtShort } from '../utils/format'

/** Dependency-free SVG chart: area = received per day, line = resolved. */
export default function TrendChart({ data }) {
  const [hover, setHover] = useState(null)
  const W = 640, H = 240, P = { l: 34, r: 12, t: 16, b: 28 }
  const max = Math.max(4, ...data.map((d) => d.new))
  const niceMax = Math.ceil(max / 4) * 4
  const x = (i) => P.l + (i * (W - P.l - P.r)) / Math.max(data.length - 1, 1)
  const y = (v) => H - P.b - (v * (H - P.t - P.b)) / niceMax
  const line = (k) => data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d[k]).toFixed(1)}`).join(' ')
  const area = `${line('new')} L${x(data.length - 1)},${H - P.b} L${x(0)},${H - P.b} Z`
  const ticks = [0, 1, 2, 3, 4].map((t) => (niceMax / 4) * t)

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Inquiries received per day, last 14 days" onMouseLeave={() => setHover(null)}>
        <defs>
          <linearGradient id="g1" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#2563eb" stopOpacity=".28" /><stop offset="1" stopColor="#2563eb" stopOpacity="0" /></linearGradient>
        </defs>
        {ticks.map((t) => (<g key={t}><line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} className="grid" /><text x={P.l - 8} y={y(t) + 4} textAnchor="end" className="axis">{t}</text></g>))}
        <path d={area} fill="url(#g1)" />
        <path d={line('new')} className="line-new" />
        <path d={line('resolved')} className="line-res" />
        {data.map((d, i) => (
          <g key={d.date}>
            {i % 2 === 0 && <text x={x(i)} y={H - 8} textAnchor="middle" className="axis">{fmtShort(d.date)}</text>}
            <rect x={x(i) - 18} y={P.t} width="36" height={H - P.t - P.b} fill="transparent" onMouseEnter={() => setHover(i)} onTouchStart={() => setHover(i)} />
            {hover === i && <line x1={x(i)} x2={x(i)} y1={P.t} y2={H - P.b} className="cursor" />}
            <circle cx={x(i)} cy={y(d.new)} r={hover === i ? 5 : 3} className="dot-new" />
          </g>
        ))}
      </svg>
      {hover !== null && (
        <div className="chart-tip" style={{ left: `${(x(hover) / W) * 100}%` }}>
          <b>{fmtShort(data[hover].date)}</b><span>Received: {data[hover].new}</span><span>Resolved: {data[hover].resolved}</span>
        </div>
      )}
      <div className="legend"><span><i className="lg lg-new" />Received</span><span><i className="lg lg-res" />Resolved</span></div>
    </div>
  )
}
