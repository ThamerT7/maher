import React from 'react'
export default function Sparkline({ points = [], w = 120, h = 36, tone = 'var(--color-brand)' }) {
  if (points.length < 2) return <svg width={w} height={h}><line x1="0" y1={h / 2} x2={w} y2={h / 2} stroke="var(--color-line)" strokeDasharray="3 3" /></svg>
  const xs = points.map((_, i) => (i / (points.length - 1)) * (w - 6) + 3)
  const ys = points.map((p) => h - 4 - p * (h - 8))
  const d = xs.map((x, i) => `${i ? 'L' : 'M'}${x},${ys[i]}`).join(' ')
  return (
    <svg width={w} height={h} className="overflow-visible">
      <path d={`${d} L${xs.at(-1)},${h} L${xs[0]},${h} Z`} fill={tone} opacity=".12" />
      <path d={d} fill="none" stroke={tone} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={xs.at(-1)} cy={ys.at(-1)} r="3" fill={tone} />
    </svg>
  )
}
