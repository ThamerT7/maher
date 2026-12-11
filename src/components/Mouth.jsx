import React from 'react'
import { POINTS, AREAS } from '../data/letters.js'

const AREA_FILL = { jawf: '#789987', halq: '#B4655B', lisan: '#234D3E', shafatan: '#C98D3C', khayshum: '#A8955F' }

/** رسم سهمي تخطيطي للفم والحلق والأنف — توضيحي، يحتاج إلى مراجعة مختصين قبل الإنتاج */
export default function Mouth({ point, area, onPoint, animate = true, compact }) {
  const p = point ? POINTS[point] : null
  const activeArea = area || p?.area
  const col = (a) => (activeArea && activeArea !== a ? 'var(--color-line)' : AREA_FILL[a])
  return (
    <svg viewBox="0 0 320 300" className="w-full" style={{ maxHeight: compact ? 220 : 320 }} role="img" aria-label="رسم تخطيطي لجهاز النطق">
      <defs>
        <linearGradient id="skin" x1="0" x2="1"><stop offset="0" stopColor="var(--color-surface-2)" /><stop offset="1" stopColor="var(--color-surface)" /></linearGradient>
        <filter id="glow"><feGaussianBlur stdDeviation="4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      </defs>
      {/* الملامح الخارجية: وجه من الجانب، الأنف يساراً */}
      <path d="M40 40 C 90 10, 200 10, 250 40 C 300 70, 300 130, 290 200 C 285 240, 270 270, 240 285 L 120 290 C 90 290, 60 270, 50 240 C 30 180, 20 120, 40 40 Z" fill="url(#skin)" stroke="var(--color-line)" strokeWidth="1.5" />
      {/* الأنف والخيشوم */}
      <path d="M48 80 C 30 110, 22 135, 40 150 L 70 146" fill="none" stroke="var(--color-ink-3)" strokeWidth="1.5" />
      <path d="M70 60 C 110 56, 160 58, 200 72" fill="none" stroke={col('khayshum')} strokeWidth="2" strokeDasharray="4 4" />
      <ellipse cx="150" cy="70" rx="48" ry="14" fill={col('khayshum')} opacity=".18" />
      {/* الحنك الأعلى (العظمي ثم اللحمي) */}
      <path d="M62 128 C 100 100, 160 92, 210 110 C 230 118, 240 128, 246 140" fill="none" stroke="var(--color-ink-2)" strokeWidth="3" strokeLinecap="round" />
      {/* الأسنان العليا والسفلى */}
      <path d="M62 128 l6 14 l6 -14" fill="var(--color-surface)" stroke="var(--color-ink-3)" strokeWidth="1.2" />
      <path d="M64 176 l5 -12 l5 12" fill="var(--color-surface)" stroke="var(--color-ink-3)" strokeWidth="1.2" />
      {/* الشفتان */}
      <path d="M54 140 C 48 146, 48 156, 56 160" fill="none" stroke={col('shafatan')} strokeWidth="4" strokeLinecap="round" />
      <path d="M56 164 C 50 170, 52 180, 60 182" fill="none" stroke={col('shafatan')} strokeWidth="4" strokeLinecap="round" />
      {/* اللسان */}
      <path d="M70 172 C 100 150, 150 140, 200 150 C 225 156, 235 170, 236 190 C 236 205, 210 210, 190 206 C 150 198, 100 196, 70 190 Z" fill={col('lisan')} opacity={activeArea === 'lisan' || !activeArea ? 0.85 : 0.35} stroke="var(--color-forest-700)" strokeWidth="1" />
      {/* الحلق */}
      <path d="M236 150 C 262 165, 274 200, 270 250" fill="none" stroke={col('halq')} strokeWidth="7" strokeLinecap="round" opacity=".7" />
      <path d="M248 142 C 268 160, 282 200, 278 250" fill="none" stroke="var(--color-ink-3)" strokeWidth="1" />
      {/* الجوف */}
      {(activeArea === 'jawf' || !activeArea) && <path d="M150 150 C 190 140, 230 160, 258 200" fill="none" stroke={col('jawf')} strokeWidth="10" strokeLinecap="round" opacity=".35" strokeDasharray="2 14" />}
      {/* نقاط المخارج القابلة للنقر */}
      {Object.entries(POINTS).map(([id, pt]) => (
        <g key={id} onClick={onPoint ? () => onPoint(id) : undefined} style={{ cursor: onPoint ? 'pointer' : 'default' }}>
          <circle cx={pt.x} cy={pt.y} r={point === id ? 9 : 5} fill={point === id ? AREA_FILL[pt.area] : 'var(--color-surface)'} stroke={AREA_FILL[pt.area]} strokeWidth="2" opacity={activeArea && activeArea !== pt.area ? 0.25 : 1} style={{ transition: 'all .35s' }} />
          {point === id && animate && <circle cx={pt.x} cy={pt.y} r="9" fill="none" stroke={AREA_FILL[pt.area]} strokeWidth="2" style={{ animation: 'pulse-ring 1.6s ease-out infinite', transformOrigin: `${pt.x}px ${pt.y}px` }} />}
        </g>
      ))}
      {p && <text x={p.x} y={p.y - 16} textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--color-ink)" fontFamily="var(--font-ui)" filter="url(#glow)">{p.name.split(' مع ')[0]}</text>}
    </svg>
  )
}

export const AreaLegend = ({ active, onPick }) => (
  <div className="flex flex-wrap gap-2">
    {AREAS.map((a) => (
      <button key={a.id} onClick={() => onPick?.(a.id)} className="chip" style={active === a.id ? { background: AREA_FILL[a.id], color: '#fff', borderColor: AREA_FILL[a.id] } : undefined}>
        <span className="w-2 h-2 rounded-full" style={{ background: AREA_FILL[a.id] }} />{a.name}
      </button>
    ))}
  </div>
)
