import React from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, UserCheck } from 'lucide-react'
import { Page } from '../components/Shell.jsx'
import { TopBar, Card, Chip, StateChip, Bar, Demo } from '../components/ui.jsx'
import Sparkline from '../components/Sparkline.jsx'
import { SKILL_BY_ID, SKILLS, TRACKS, SKILL_STATES } from '../data/skills.js'
import { lessonForSkill } from '../data/lessons.js'
import { ALL_RULES } from '../data/tajweed.js'
import { letter as L } from '../data/letters.js'
import { skillForRule } from './Tajweed.jsx'
import { Example } from './LetterLesson.jsx'
import { useStore } from '../store/useStore.js'
import { ar, relDay } from '../lib/format.js'

export default function SkillDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const s = SKILL_BY_ID[id]
  const { skills, mistakes, reviews } = useStore()
  if (!s) return <Page><TopBar title="مهارة" /></Page>
  const st = skills[id] || { state: 'unassessed', confidence: 0, evidence: 0, history: [] }
  const track = TRACKS.find((t) => t.id === s.track)
  const lesson = lessonForSkill(id)
  const ms = mistakes.filter((m) => m.skill === id)
  const rv = reviews.filter((r) => r.skill === id && !r.done)
  const rules = ALL_RULES.filter((r) => skillForRule(r.id) === id)
  const l = s.letter ? L(s.letter) : null
  const examples = l ? l.examples : rules.flatMap((r) => r.examples.slice(0, 1).map((e) => e.word))
  const confLabel = st.evidence === 0 ? 'لا أدلة بعد' : st.evidence < 3 ? 'ثقة منخفضة (أدلة قليلة)' : st.evidence < 6 ? 'ثقة متوسطة' : 'ثقة عالية'
  return (
    <Page>
      <TopBar title={s.name} sub={track.name} right={<Demo>تجريبي</Demo>} />
      <div className="px-5">
        <div className="card-brand p-5 grain">
          <div className="flex items-center gap-3"><StateChip state={st.state} /><span className="text-xs opacity-80">{SKILL_STATES[st.state]?.label !== 'إتقان مؤكد بشرياً' && st.state.includes('Mastery') ? 'بانتظار تأكيد معلّم' : ''}</span></div>
          <div className="mt-4 flex items-end gap-4">
            <div><p className="text-[11px] opacity-75">مستوى الثقة بالمهارة</p><p className="text-3xl font-semibold tabular">{st.evidence ? `${ar(Math.round(st.confidence * 100))}٪` : '—'}</p><p className="text-[11px] opacity-75">{confLabel} · {ar(st.evidence)} أدلة</p></div>
            <div className="flex-1 flex justify-end"><Sparkline points={st.history.map((h) => h[1])} w={150} h={46} tone="#DCCFA8" /></div>
          </div>
          <Bar className="mt-3" value={st.confidence} tone="var(--color-gold)" />
        </div>

        <Card className="mt-3"><p className="text-xs font-semibold text-[var(--color-ink-3)] mb-2">سجل الأداء</p>
          {st.history.length ? <ul className="text-sm divide-y divide-[var(--color-line)]">{[...st.history].reverse().map((h, i) => <li key={i} className="py-2 flex items-center justify-between"><span className="text-[var(--color-ink-2)] text-xs">{h[0]}</span><Bar className="w-32" h={4} value={h[1]} /><span className="tabular text-xs">{ar(Math.round(h[1] * 100))}٪</span></li>)}</ul> : <p className="text-sm text-[var(--color-ink-3)]">لم تُقيَّم هذه المهارة بعد. لا نعرض دقة غير مدعومة بأدلة.</p>}
        </Card>

        {ms.length > 0 && <Card className="mt-3"><p className="text-xs font-semibold text-[var(--color-ink-3)] mb-2">الأخطاء المرتبطة</p>{ms.map((m) => <div key={m.id} className="flex items-center gap-2 py-1.5 text-sm"><span className="flex-1">{m.title}</span><Chip tone={m.status === 'open' ? 'rose' : m.status === 'improving' ? 'amber' : 'sage'}>{m.status === 'open' ? 'مفتوح' : m.status === 'improving' ? 'قيد التحسن' : 'صُحّح'}</Chip></div>)}</Card>}
        {l && <Card className="mt-3"><p className="text-xs font-semibold text-[var(--color-ink-3)] mb-2">أخطاء شائعة في هذا الحرف</p><ul className="text-sm space-y-1">{l.mistakes.map((m) => <li key={m}>• {m}</li>)}</ul></Card>}

        {examples.length > 0 && <div className="mt-3"><p className="text-xs font-semibold text-[var(--color-ink-3)] mb-2">أمثلة قرآنية ذات صلة</p><div className="grid grid-cols-2 gap-2">{examples.slice(0, 4).map((w) => <Example key={w} w={w} />)}</div></div>}

        <Card className="mt-3"><p className="text-xs font-semibold text-[var(--color-ink-3)] mb-2">الدروس والتدريب المقترح</p>
          <div className="flex flex-col gap-2">
            {lesson && <button onClick={() => nav(`/lesson/${lesson.id}`)} className="flex items-center gap-2 text-sm text-right"><span className="flex-1">{lesson.title} — درس تفاعلي</span><ChevronLeft size={14} /></button>}
            {rules.slice(0, 3).map((r) => <button key={r.id} onClick={() => nav(`/academy/tajweed/${r.id}`)} className="flex items-center gap-2 text-sm text-right"><span className="flex-1">{r.name}</span><ChevronLeft size={14} /></button>)}
            {l && <button onClick={() => nav(`/academy/makharij/${l.ch}`)} className="flex items-center gap-2 text-sm text-right"><span className="flex-1">معمل المخارج: حرف {l.name}</span><ChevronLeft size={14} /></button>}
            {!lesson && !rules.length && !l && <button onClick={() => nav(track.route)} className="flex items-center gap-2 text-sm text-right"><span className="flex-1">مسار {track.name}</span><ChevronLeft size={14} /></button>}
          </div>
        </Card>
        {rv.length > 0 && <Card className="mt-3 flex items-center gap-3"><span className="flex-1 text-sm">إعادة تقييم مجدولة</span><Chip tone="gold">{relDay(rv[0].due)}</Chip></Card>}
        <div className="mt-3 mb-4 flex gap-2">{s.req.length > 0 && <div className="flex-1 card p-3"><p className="text-[10px] text-[var(--color-ink-3)]">تبنى على</p><div className="flex flex-wrap gap-1 mt-1">{s.req.map((r) => <Chip key={r} onClick={() => nav(`/mastery/skill/${r}`)}>{SKILL_BY_ID[r].name}</Chip>)}</div></div>}<button onClick={() => nav('/teacher')} className="card p-3 text-xs flex items-center gap-1 text-[var(--color-brand)]"><UserCheck size={14} /> تأكيد بشري</button></div>
      </div>
    </Page>
  )
}
