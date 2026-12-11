import React, { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Crown, ChevronLeft, Info } from 'lucide-react'
import { Page } from '../components/Shell.jsx'
import { TopBar, Chip, StateChip, Sheet, Demo } from '../components/ui.jsx'
import { SKILLS, SKILL_BY_ID, TRACKS, SKILL_STATES } from '../data/skills.js'
import { lessonForSkill } from '../data/lessons.js'
import { useStore } from '../store/useStore.js'
import { ar, cx } from '../lib/format.js'

const TONE = { unassessed: ['var(--color-surface)', 'var(--color-line)'], notStarted: ['var(--color-surface)', 'var(--color-line)'], learning: ['var(--color-sage-100)', 'var(--color-sage)'], needsPractice: ['#F3E7D3', '#C98D3C'], reinforcing: ['#F1EAD2', '#C5B486'], aiMastery: ['#234D3E', '#234D3E'], humanMastery: ['#234D3E', '#C5B486'], review: ['#F1E0DD', '#B4655B'] }

export default function MasteryMap() {
  const nav = useNavigate()
  const skills = useStore((s) => s.skills)
  const [sel, setSel] = useState(null)
  const [track, setTrack] = useState(null)
  const W = 100, H = 202
  const edges = useMemo(() => SKILLS.flatMap((s) => s.req.map((r) => [SKILL_BY_ID[r], s])), [])
  const counts = useMemo(() => { const c = {}; for (const s of SKILLS) { const st = skills[s.id]?.state || 'unassessed'; c[st] = (c[st] || 0) + 1 } return c }, [skills])
  const s = sel ? SKILL_BY_ID[sel] : null
  const st = s ? skills[s.id] : null
  const lesson = s ? lessonForSkill(s.id) : null
  const dim = (x) => track && x.track !== track

  return (
    <Page pad={false}>
      <TopBar title="خريطة الإتقان" sub="كل مهارة متصلة بما قبلها وبما بعدها" right={<Demo>حالة تجريبية</Demo>} />
      <div className="px-4 flex gap-2 overflow-x-auto no-scrollbar pb-2">
        <Chip onClick={() => setTrack(null)} tone={!track ? 'brand' : ''}>الكل</Chip>
        {TRACKS.map((t) => <Chip key={t.id} onClick={() => setTrack(track === t.id ? null : t.id)} tone={track === t.id ? 'brand' : ''} className="shrink-0"><span className="w-2 h-2 rounded-full" style={{ background: t.color }} />{t.short}</Chip>)}
      </div>
      <div className="px-3 mt-1">
        <div className="card pattern overflow-hidden relative" style={{ aspectRatio: '100/202' }}>
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full" style={{ direction: 'ltr' }}>
            <defs><filter id="sh"><feDropShadow dx="0" dy="0.6" stdDeviation="0.6" floodColor="#0E211B" floodOpacity=".25" /></filter></defs>
            {edges.map(([a, b]) => { const done = ['aiMastery', 'humanMastery', 'reinforcing'].includes(skills[a.id]?.state); const my = (a.y + b.y) / 2; return <path key={a.id + b.id} d={`M${a.x} ${a.y} C ${a.x} ${my}, ${b.x} ${my}, ${b.x} ${b.y}`} fill="none" stroke={done ? 'var(--color-brand)' : 'var(--color-line)'} strokeWidth={done ? 0.7 : 0.5} strokeDasharray={done ? '' : '1.2 1.2'} opacity={dim(a) || dim(b) ? 0.2 : 0.9} /> })}
            {SKILLS.map((k) => { const state = skills[k.id]?.state || 'unassessed'; const [fill, stroke] = TONE[state]; const r = k.crown ? 4.6 : k.hero ? 4.2 : 3.3; const t = TRACKS.find((x) => x.id === k.track); const active = sel === k.id; return (
              <g key={k.id} onClick={() => setSel(k.id)} style={{ cursor: 'pointer', opacity: dim(k) ? 0.25 : 1, transition: 'opacity .3s' }}>
                {active && <circle cx={k.x} cy={k.y} r={r + 2.2} fill="none" stroke={t.color} strokeWidth="0.6" style={{ animation: 'pulse-ring 1.6s ease-out infinite', transformOrigin: `${k.x}px ${k.y}px` }} />}
                <circle cx={k.x} cy={k.y} r={r} fill={fill} stroke={stroke} strokeWidth={state === 'humanMastery' ? 1.1 : 0.7} filter="url(#sh)" />
                {k.hero && <circle cx={k.x} cy={k.y} r={r + 0.9} fill="none" stroke="var(--color-gold)" strokeWidth="0.35" />}
                {k.crown ? <text x={k.x} y={k.y + 1.3} textAnchor="middle" fontSize="3.6" fill="var(--color-gold)">★</text> : k.letter ? <text x={k.x} y={k.y + 1.5} textAnchor="middle" fontSize="4.2" fill={['aiMastery', 'humanMastery'].includes(state) ? '#fff' : 'var(--color-ink)'} fontFamily="var(--font-quran)">{k.letter}</text> : <circle cx={k.x} cy={k.y} r="0.9" fill={['aiMastery', 'humanMastery'].includes(state) ? '#fff' : t.color} />}
                <text x={k.x} y={k.y + r + 3.3} textAnchor="middle" fontSize="2.6" fontWeight="600" fill="var(--color-ink-2)" fontFamily="var(--font-ui)" stroke="var(--color-surface)" strokeWidth="1.1" strokeLinejoin="round" paintOrder="stroke" style={{ direction: 'rtl' }}>{(k.lbl || k.name).split('|').map((ln, i) => <tspan key={i} x={k.x} dy={i ? 2.9 : 0}>{ln}</tspan>)}</text>
              </g>
            ) })}
          </svg>
        </div>
        <div className="mt-3 card p-3 flex flex-wrap gap-x-3 gap-y-1.5 text-[10.5px]">
          {Object.entries(SKILL_STATES).map(([k, v]) => <span key={k} className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full border" style={{ background: TONE[k][0], borderColor: TONE[k][1] }} />{v.label}{counts[k] ? <span className="text-[var(--color-ink-3)] tabular"> {ar(counts[k])}</span> : ''}</span>)}
        </div>
        <p className="mt-2 mb-28 text-[11px] text-[var(--color-ink-3)] flex gap-1.5 items-start"><Info size={13} className="mt-0.5 shrink-0" /> لا نجبرك على تكرار ما أثبتَّه. الإتقان الآلي مبدئي حتى يؤكده معلّم.</p>
      </div>

      <Sheet open={!!s} onClose={() => setSel(null)} title={s?.name}>
        {s && (
          <div>
            <div className="flex items-center gap-2 flex-wrap"><StateChip state={st?.state || 'unassessed'} /><Chip><span className="w-2 h-2 rounded-full" style={{ background: TRACKS.find((t) => t.id === s.track).color }} />{TRACKS.find((t) => t.id === s.track).name}</Chip>{st?.evidence ? <Chip>{ar(st.evidence)} أدلة تقييم</Chip> : null}</div>
            {s.req.length > 0 && <div className="mt-4"><p className="text-xs font-semibold text-[var(--color-ink-3)] mb-1.5">يبنى على</p><div className="flex flex-wrap gap-1.5">{s.req.map((r) => <Chip key={r} onClick={() => setSel(r)} tone={['aiMastery', 'humanMastery', 'reinforcing'].includes(skills[r]?.state) ? 'brand' : ''}>{SKILL_BY_ID[r].name}</Chip>)}</div></div>}
            {SKILLS.some((x) => x.req.includes(s.id)) && <div className="mt-3"><p className="text-xs font-semibold text-[var(--color-ink-3)] mb-1.5">يفتح</p><div className="flex flex-wrap gap-1.5">{SKILLS.filter((x) => x.req.includes(s.id)).map((x) => <Chip key={x.id} onClick={() => setSel(x.id)}>{x.name}</Chip>)}</div></div>}
            <div className="mt-5 grid grid-cols-2 gap-2">
              {lesson ? <button onClick={() => nav(`/lesson/${lesson.id}`)} className="btn btn-primary text-sm">{st?.state && st.state !== 'unassessed' ? 'تابع الدرس' : 'ابدأ الدرس'}</button> : <button onClick={() => nav(TRACKS.find((t) => t.id === s.track).route)} className="btn btn-primary text-sm">افتح المسار</button>}
              <button onClick={() => nav(`/mastery/skill/${s.id}`)} className="btn btn-ghost text-sm">سجل المهارة <ChevronLeft size={14} /></button>
            </div>
          </div>
        )}
      </Sheet>
    </Page>
  )
}
