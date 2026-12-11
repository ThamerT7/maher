import React from 'react'
/** رادار سباعي — الأبعاد غير المقيَّمة تُرسم باهتة بلا قيمة بدل اختلاق دقة */
export default function Radar({ dims, values, prev, size = 260 }) {
  const cx = size / 2, cy = size / 2, R = size / 2 - 34
  const n = dims.length
  const pt = (i, r) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)] }
  const poly = (vals) => vals.map((v, i) => pt(i, R * (v == null ? 0 : v))).map((p) => p.join(',')).join(' ')
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-[300px] mx-auto">
      {[0.25, 0.5, 0.75, 1].map((g) => <polygon key={g} points={dims.map((_, i) => pt(i, R * g).join(',')).join(' ')} fill="none" stroke="var(--color-line)" strokeWidth="1" />)}
      {dims.map((_, i) => { const [x, y] = pt(i, R); return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="var(--color-line)" /> })}
      {prev && <polygon points={poly(prev)} fill="color-mix(in oklab, var(--color-gold) 25%, transparent)" stroke="var(--color-gold)" strokeDasharray="4 3" strokeWidth="1.2" />}
      <polygon points={poly(values)} fill="color-mix(in oklab, var(--color-brand) 28%, transparent)" stroke="var(--color-brand)" strokeWidth="2" strokeLinejoin="round" style={{ transition: 'all 1s' }} />
      {values.map((v, i) => { if (v == null) return null; const [x, y] = pt(i, R * v); return <circle key={i} cx={x} cy={y} r="3.5" fill="var(--color-brand)" stroke="var(--color-surface)" strokeWidth="2" /> })}
      {dims.map((d, i) => { const [x, y] = pt(i, R + 20); const un = values[i] == null; return <text key={d.id} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize="10.5" fontWeight="600" fill={un ? 'var(--color-ink-3)' : 'var(--color-ink)'} fontFamily="var(--font-ui)">{d.short}{un ? ' ؟' : ''}</text> })}
    </svg>
  )
}
