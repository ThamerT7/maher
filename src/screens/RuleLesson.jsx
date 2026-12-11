import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { HelpCircle, Clock, Volume2, AlertTriangle, MapPin, Dumbbell, ClipboardCheck, ChevronLeft } from 'lucide-react'
import { Page } from '../components/Shell.jsx'
import { TopBar, Card, Chip, Demo, StateChip } from '../components/ui.jsx'
import AudioButton from '../components/AudioButton.jsx'
import RecordPanel from '../components/RecordPanel.jsx'
import { RULE_BY_ID } from '../data/tajweed.js'
import { skillForRule } from './Tajweed.jsx'
import { lessonForSkill } from '../data/lessons.js'
import { useStore } from '../store/useStore.js'
import { loadAyah, locate, wordAudioUrl, ayahAudioUrl } from '../lib/quran.js'
import { ar, cx } from '../lib/format.js'

function RefExample({ e, reciter }) {
  const [d, setD] = useState(null)
  useEffect(() => { let ok = true; loadAyah(e.ref).then(({ ayah }) => { if (!ok || !ayah) return; const loc = locate(ayah.t, e.word); setD({ ayah, loc }) }); return () => { ok = false } }, [e.ref])
  const [s] = e.ref.split(':').map(Number)
  return (
    <div className="card p-3">
      <div className="flex items-center gap-3">
        <AudioButton size="sm" tone="soft" url={d?.loc && d.loc.span === 1 ? wordAudioUrl(s, d.ayah.n, d.loc.i) : d ? ayahAudioUrl(reciter, d.ayah.g) : null} />
        <span className="flex-1 quran text-2xl">{e.word}</span>
        <span className="text-[11px] text-[var(--color-ink-3)] tabular">{ar(e.ref.replace(':', '؛'))}</span>
      </div>
      {e.note && <p className="text-[11px] text-[var(--color-ink-3)] mt-1.5">{e.note}</p>}
      {d?.ayah && <p className="quran text-sm text-[var(--color-ink-2)] mt-2 leading-[1.9]">{d.ayah.t.split(/\s+/).map((w, i) => <span key={i} className={cx(d.loc && i >= d.loc.i && i < d.loc.i + d.loc.span && 'text-[var(--color-brand)] dark:text-[#9CCDB9] font-bold')}>{w} </span>)}</p>}
    </div>
  )
}

export default function RuleLesson() {
  const { id } = useParams()
  const nav = useNavigate()
  const r = RULE_BY_ID[id]
  const reciter = useStore((s) => s.profile.reciter)
  const skillId = r ? skillForRule(r.id) : null
  const st = useStore((s) => (skillId ? s.skills[skillId] : null))
  const lesson = skillId ? lessonForSkill(skillId) : null
  const [done, setDone] = useState(false)
  if (!r) return <Page><TopBar title="حكم" /></Page>
  const blocks = [
    ['ما الحكم؟', r.what, HelpCircle], ['متى يُطبّق؟', r.when, Clock], ['كيف يُسمع؟', r.sound, Volume2],
  ]
  return (
    <Page>
      <TopBar title={r.name} sub={r.groupTitle} right={st && <StateChip state={st.state} />} />
      <div className="px-5">
        <div className="card p-5 pattern text-center">
          {r.letters && <p className="quran text-4xl leading-[1.6] text-[var(--color-brand)] dark:text-[#9CCDB9]">{r.letters}</p>}
          {r.beats && <div className="mt-2 flex justify-center gap-1">{Array.from({ length: r.beats }).map((_, i) => <span key={i} className="w-6 h-2 rounded-full bg-[var(--color-gold)]" style={{ animation: `rise .5s ${i * 0.12}s both` }} />)}</div>}
          {r.beats && <p className="text-xs text-[var(--color-ink-3)] mt-2">{ar(r.beats)} حركات — بوتيرة قراءتك</p>}
        </div>
        <div className="mt-3 flex flex-col gap-2">
          {blocks.map(([t, text, Icon]) => <Card key={t} className="flex gap-3"><span className="w-9 h-9 rounded-xl bg-[var(--color-surface-2)] grid place-items-center shrink-0 text-[var(--color-brand)] dark:text-[#9CCDB9]"><Icon size={17} /></span><div><p className="text-xs font-semibold text-[var(--color-ink-3)]">{t}</p><p className="text-sm mt-0.5 leading-relaxed">{text}</p></div></Card>)}
          <Card className="flex gap-3"><span className="w-9 h-9 rounded-xl bg-[var(--color-amber-100)] dark:bg-[rgba(201,141,60,.18)] grid place-items-center shrink-0 text-[#7A5218] dark:text-[#EBC58A]"><AlertTriangle size={17} /></span><div><p className="text-xs font-semibold text-[var(--color-ink-3)]">الأخطاء الشائعة</p><ul className="text-sm mt-1 space-y-1">{r.mistakes.map((m) => <li key={m}>• {m}</li>)}</ul></div></Card>
        </div>

        <div className="mt-5 flex items-center gap-2 mb-2"><MapPin size={15} className="text-[var(--color-ink-3)]" /><p className="text-xs font-semibold text-[var(--color-ink-3)]">أين يظهر في القرآن؟ — أمثلة موثّقة مع الصوت</p></div>
        <div className="flex flex-col gap-2">{r.examples.map((e) => <RefExample key={e.ref + e.word} e={e} reciter={reciter} />)}</div>

        <Card className="mt-5 flex gap-3"><span className="w-9 h-9 rounded-xl bg-[var(--color-surface-2)] grid place-items-center shrink-0 text-[var(--color-brand)] dark:text-[#9CCDB9]"><Dumbbell size={17} /></span><div><p className="text-xs font-semibold text-[var(--color-ink-3)]">كيف أتدرب؟</p><p className="text-sm mt-0.5 leading-relaxed">{r.practice}</p></div></Card>
        <Card className="mt-2 text-center">
          <p className="text-xs font-semibold text-[var(--color-ink-3)] flex items-center justify-center gap-1"><ClipboardCheck size={14} /> كيف يُقيَّم الإتقان؟</p>
          <p className="text-sm mt-1 leading-relaxed text-[var(--color-ink-2)]">بتسجيل الحكم في موضعين مختلفين على الأقل غير أمثلة الدرس، ثم إعادة التقييم بعد أيام. لا يُحسب الإتقان بالإجابة النظرية.</p>
          <div className="mt-3"><RecordPanel compact hint="سجّل المثال الأول" onDone={() => setDone(true)} /></div>
          {done && <p className="text-xs mt-2 text-[var(--color-ink-2)]">سُجّل. التقييم الآلي <Demo>محاكاة</Demo> — استمع إلى تسجيلك وقارنه بالمثال.</p>}
        </Card>
        {lesson && <button onClick={() => nav(`/lesson/${lesson.id}`)} className="btn btn-primary w-full mt-4">الدرس التفاعلي: {lesson.title} <ChevronLeft size={16} /></button>}
        <div className="h-4" />
      </div>
    </Page>
  )
}
