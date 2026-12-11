import React, { useMemo } from 'react'
import { ar } from '../lib/format.js'

/** خريطة حرارية لأيام التلاوة خلال ١٢ أسبوعاً — من سجل الجلسات الحقيقي */
export default function Heatmap({ sessions, weeks = 12 }) {
  const { cells, max, total, days } = useMemo(() => {
    const count = {}
    for (const s of sessions) { const d = s.at.slice(0, 10); count[d] = (count[d] || 0) + (s.words || 1) }
    const today = new Date(); const start = new Date(today); start.setDate(today.getDate() - (weeks * 7 - 1) - today.getDay())
    const cells = []
    for (let i = 0; i < weeks * 7 + today.getDay() + 1; i++) { const d = new Date(start); d.setDate(start.getDate() + i); if (d > today) break; const k = d.toISOString().slice(0, 10); cells.push({ k, v: count[k] || 0 }) }
    const max = Math.max(1, ...cells.map((c) => c.v))
    return { cells, max, total: sessions.length, days: Object.keys(count).length }
  }, [sessions, weeks])
  const cols = []
  for (let i = 0; i < cells.length; i += 7) cols.push(cells.slice(i, i + 7))
  return (
    <div>
      <div className="flex gap-[3px] overflow-x-auto no-scrollbar" dir="ltr">
        {cols.map((col, ci) => <div key={ci} className="flex flex-col gap-[3px]">{col.map((c) => <span key={c.k} title={`${c.k}: ${c.v} كلمة`} className="w-[11px] h-[11px] rounded-[3px]" style={{ background: c.v ? `color-mix(in oklab, var(--color-brand) ${25 + Math.round((c.v / max) * 75)}%, var(--color-surface-2))` : 'var(--color-surface-2)' }} />)}</div>)}
      </div>
      <p className="text-[11px] text-[var(--color-ink-3)] mt-2">{ar(days)} يوم تلاوة · {ar(total)} جلسة خلال {ar(weeks)} أسبوعاً</p>
    </div>
  )
}
