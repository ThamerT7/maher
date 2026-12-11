import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, ChevronLeft, Map, Sparkles, RotateCcw, BookOpenCheck } from 'lucide-react'
import { Page } from '../components/Shell.jsx'
import { Section, Card, Chip, Bar, StateChip } from '../components/ui.jsx'
import { TRACKS, SKILLS, SKILL_BY_ID } from '../data/skills.js'
import { LESSON_LIST } from '../data/lessons.js'
import { ALL_RULES } from '../data/tajweed.js'
import { LETTERS } from '../data/letters.js'
import { useStore } from '../store/useStore.js'
import { recommendedLessons } from '../engines/recommend.js'
import { ar, cx } from '../lib/format.js'

export default function Academy() {
  const nav = useNavigate()
  const state = useStore()
  const { skills, lessons } = state
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')
  const recs = recommendedLessons(state, 2)
  const inProgress = LESSON_LIST.find((l) => lessons[l.id] && !lessons[l.id].completed)
  const completed = SKILLS.filter((s) => ['aiMastery', 'humanMastery'].includes(skills[s.id]?.state))
  const needReview = SKILLS.filter((s) => ['review', 'reinforcing'].includes(skills[s.id]?.state))
  const results = useMemo(() => {
    if (!q) return null
    const r = []
    for (const l of LESSON_LIST) if (l.title.includes(q)) r.push({ t: l.title, s: 'درس', to: `/lesson/${l.id}` })
    for (const x of ALL_RULES) if (x.name.includes(q)) r.push({ t: x.name, s: x.groupTitle, to: `/academy/tajweed/${x.id}` })
    for (const l of LETTERS) if (l.name.includes(q) || l.ch === q) r.push({ t: `حرف ${l.name}`, s: 'المخارج', to: `/academy/makharij/${l.ch}` })
    for (const s of SKILLS) if (s.name.includes(q)) r.push({ t: s.name, s: 'مهارة', to: `/mastery/skill/${s.id}` })
    return r.slice(0, 8)
  }, [q])
  const trackProgress = (t) => { const ss = SKILLS.filter((s) => s.track === t.id); const done = ss.filter((s) => ['aiMastery', 'humanMastery', 'reinforcing'].includes(skills[s.id]?.state)).length; return { done, total: ss.length } }
  const visibleTracks = filter === 'all' ? TRACKS : TRACKS.filter((t) => t.id === filter)

  return (
    <Page>
      <header className="px-5 pt-5">
        <p className="eyebrow">أكاديمية ماهر</p>
        <h1 className="text-2xl font-semibold mt-1">تعلّم كما يعلّم الشيخ</h1>
        <p className="text-sm text-[var(--color-ink-2)] mt-1">منهج متدرج، ودروس قصيرة عملية، ومسار مخصص لأخطائك الحقيقية.</p>
        <label className="mt-4 card flex items-center gap-2 px-4 py-3"><Search size={18} className="text-[var(--color-ink-3)]" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن حكم، حرف، أو درس" className="flex-1 bg-transparent outline-none text-sm" /></label>
        {results && <ul className="card mt-2 divide-y divide-[var(--color-line)]">{results.length ? results.map((r) => <li key={r.to + r.t}><button onClick={() => nav(r.to)} className="w-full px-4 py-2.5 text-right flex items-center gap-2"><span className="flex-1 text-sm">{r.t}</span><Chip>{r.s}</Chip></button></li>) : <li className="px-4 py-3 text-sm text-[var(--color-ink-3)]">لا نتائج</li>}</ul>}
      </header>

      <div className="px-5 mt-5 grid grid-cols-2 gap-3">
        <button onClick={() => nav('/academy/map')} className="card-brand p-4 text-right grain relative overflow-hidden">
          <Map size={22} className="opacity-90" /><p className="font-semibold mt-3">خريطة الإتقان</p><p className="text-[11px] opacity-75 mt-0.5">شجرة مهاراتك التفاعلية</p>
        </button>
        <button onClick={() => nav('/academy/tracks')} className="card p-4 text-right">
          <BookOpenCheck size={22} className="text-[var(--color-brand)] dark:text-[#9CCDB9]" /><p className="font-semibold mt-3">التعلم المنهجي</p><p className="text-[11px] text-[var(--color-ink-3)] mt-0.5">٦ مسارات متدرجة</p>
        </button>
      </div>

      {inProgress && (
        <Section title="تابع رحلتك التعليمية">
          <Card onClick={() => nav(`/lesson/${inProgress.id}`)} className="flex items-center gap-3">
            <span className="w-12 h-12 rounded-2xl bg-[var(--color-brand)] text-white grid place-items-center quran text-2xl">{inProgress.letter || '•'}</span>
            <div className="flex-1"><p className="font-medium text-sm">{inProgress.title}</p><Bar className="mt-2" value={(lessons[inProgress.id].stage || 0) / 7} /><p className="text-[11px] text-[var(--color-ink-3)] mt-1">المرحلة {ar((lessons[inProgress.id].stage || 0) + 1)} من ٧</p></div><ChevronLeft size={18} className="text-[var(--color-ink-3)]" />
          </Card>
        </Section>
      )}

      <Section title="التعلم المخصص — مقترح لك">
        <div className="flex flex-col gap-2">
          {recs.map(({ lesson, reason }) => (
            <Card key={lesson.id} onClick={() => nav(`/lesson/${lesson.id}`)} className="flex items-center gap-3">
              <span className="w-11 h-11 rounded-xl bg-[var(--color-surface-2)] grid place-items-center quran text-xl text-[var(--color-brand)] dark:text-[#9CCDB9]">{lesson.letter || 'ۣ'}</span>
              <div className="flex-1 min-w-0"><p className="font-medium text-sm">{lesson.title}</p><p className="text-[11px] text-[var(--color-ink-3)] flex items-center gap-1"><Sparkles size={11} /> {reason}</p></div>
              <span className="text-[11px] text-[var(--color-ink-3)] tabular">{ar(lesson.minutes)} د</span>
            </Card>
          ))}
        </div>
      </Section>

      <Section title="مسارات التعلم" action="الكل" onAction={() => nav('/academy/tracks')}>
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2 -mx-5 px-5 mb-1">
          <Chip onClick={() => setFilter('all')} tone={filter === 'all' ? 'brand' : ''}>الكل</Chip>
          {TRACKS.map((t) => <Chip key={t.id} onClick={() => setFilter(t.id)} tone={filter === t.id ? 'brand' : ''} className="shrink-0">{t.short}</Chip>)}
        </div>
        <div className="flex flex-col gap-2">
          {visibleTracks.map((t) => { const p = trackProgress(t); return (
            <Card key={t.id} onClick={() => nav(t.route)} className="flex items-center gap-3">
              <span className="w-12 h-12 rounded-2xl grid place-items-center quran text-2xl text-white" style={{ background: t.color }}>{t.icon}</span>
              <div className="flex-1"><p className="font-medium text-sm">{t.name}</p><p className="text-[11px] text-[var(--color-ink-3)]">{t.desc}</p><div className="flex items-center gap-2 mt-1.5"><Bar value={p.done / p.total} className="flex-1" h={4} /><span className="text-[10px] tabular text-[var(--color-ink-3)]">{ar(p.done)}/{ar(p.total)}</span></div></div>
            </Card>
          ) })}
        </div>
      </Section>

      <Section title="مهارات تحتاج إلى إعادة تقييم">
        {needReview.length ? <div className="flex flex-col gap-2">{needReview.slice(0, 3).map((s) => <Card key={s.id} onClick={() => nav(`/mastery/skill/${s.id}`)} className="flex items-center gap-3 !py-3"><RotateCcw size={16} className="text-[var(--color-gold-600)]" /><span className="flex-1 text-sm">{s.name}</span><StateChip state={skills[s.id].state} /></Card>)}</div> : <p className="text-sm text-[var(--color-ink-3)]">لا شيء الآن.</p>}
      </Section>

      <Section title="مهاراتك المكتملة">
        <Card className="flex items-center gap-3"><div className="flex-1"><p className="text-sm font-medium">{ar(completed.length)} مهارة من {ar(SKILLS.length)}</p><Bar className="mt-2" value={completed.length / SKILLS.length} tone="var(--color-gold)" /></div><button onClick={() => nav('/mastery')} className="text-xs text-[var(--color-brand)]">التفاصيل</button></Card>
      </Section>
    </Page>
  )
}
