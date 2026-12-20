const slug = (s) => s.toLowerCase().replace(/\s+/g, '-')
export const CategoryBadge = ({ value }) => <span className={`badge cat-${slug(value)}`}>{value}</span>
export const UrgencyBadge = ({ value }) => <span className={`badge urg-${slug(value)}`}>● {value}</span>
export const StatusBadge = ({ value }) => <span className={`badge st-${slug(value)}`}>{value}</span>
export const Avatar = ({ name, size = 36 }) => {
  const hue = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 360
  return <span className="avatar" style={{ width: size, height: size, background: `hsl(${hue} 60% 90%)`, color: `hsl(${hue} 55% 30%)`, fontSize: size * 0.38 }}>
    {name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()}</span>
}
