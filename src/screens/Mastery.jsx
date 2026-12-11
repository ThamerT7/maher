import React, { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, Grid3X3, History, UserCheck, TrendingUp, Settings, Flame, Target, Plus, Trash2, EyeOff, ListChecks, Ear } from 'lucide-react'
import { useState } from 'react'
import Heatmap from '../components/Heatmap.jsx'
import { Sheet } from '../components/ui.jsx'
import { wordLevel } from '../lib/hifz.js'
import { useSurahList } from '../hooks/useSurah.js'
import { Page } from '../components/Shell.jsx'
import { Section, Card, Chip, Bar, Ring, Demo, StateChip } from '../components/ui.jsx'
import Radar from '../components/Radar.jsx'
import Sparkline from '../components/Sparkline.jsx'
import { DIMENSIONS, SKILLS, SKILL_BY_ID, STAGES, TRACKS } from '../data/skills.js'
import { ALL_RULES } from '../data/tajweed.js'
import { skillForRule } from './Tajweed.jsx'
import { useStore } from '../store/useStore.js'
import { ar, relDay } from '../lib/format.js'

const dimSkills = { accuracy: ['harakat', 'tanween-sukoon', 'shaddah', 'words', 'phrases'], makharij: ['mk-halq', 'mk-lisan-aqsa', 'mk-lisan-wasat', 'mk-dad', 'mk-lam-nun-ra', 'mk-nat', 'mk-safir', 'mk-lathawi', 'mk-shafatan'], sifat: ['sf-hams-jahr', 'sf-shidda', 'sf-istila', 'sf-single', 'sf-istitala'], tajweed: ['tj-nun', 'tj-mim', 'tj-ghunna', 'tj-tafkhim', 'tj-ra-lam', 'tj-idgham'], timing: ['tj-madd-tabii', 'tj-madd-far', 'pf-timing'], waqf: ['wq-signs', 'wq-meaning', 'wq-ibtida'], fluency: ['pf-maratib', 'pf-fluency'] }

export default function Mastery() {
  const nav = useNavigate()
  const { profile, skills, mistakes, reviews, lessons, assessments, sessions, wordStats, goals, addGoal, removeGoal } = useStore()
  const list = useSurahList()
  const [goalSheet, setGoalSheet] = useState(false)
  const [g, setG] = useState({ kind: 'review', surah: 112, cadence: 'week' })
  const hifz = useMemo(() => { const out = { red: 0, orange: 0, yellow: 0, green: 0, bySurah: {} }; for (const [k, v] of Object.entries(wordStats)) { const l = wordLevel(v); if (!l) continue; out[l.level]++; const sn = Number(k.split(':')[0]); out.bySurah[sn] = (out.bySurah[sn] || 0) + 1 } return out }, [wordStats])
  const goalProgress = (goal) => { const since = new Date(); since.setDate(since.getDate() - (goal.cadence === 'day' ? 1 : 7)); const n = sessions.filter((x) => new Date(x.at) >= since && (goal.surah ? x.surah === goal.surah : true) && (goal.kind === 'review' ? x.mode !== 'follow' : goal.kind === 'read' ? true : x.mode === 'hidden' || x.mode === 'test')).length; return n }
  const sname = (n) => list.find((x) => x.n === n)?.name || `سورة ${ar(n)}`
  const dims = useMemo(() => DIMENSIONS.map((d) => { const ids = dimSkills[d.id]; const assessed = ids.filter((k) => skills[k]?.evidence > 0); if (!assessed.length) return { ...d, value: null, coverage: 0 }; const v = assessed.reduce((a, k) => a + (skills[k].confidence || 0), 0) / assessed.length; return { ...d, value: v, coverage: assessed.length / ids.length } }), [skills])
  const prev = dims.map((d) => (d.value == null ? null : Math.max(0.2, d.value - 0.12)))
  const mastered = SKILLS.filter((s) => ['aiMastery', 'humanMastery'].includes(skills[s.id]?.state))
  const human = SKILLS.filter((s) => skills[s.id]?.state === 'humanMastery')
  const assessedCount = SKILLS.filter((s) => skills[s.id]?.evidence > 0).length
  const open = mistakes.filter((m) => m.status === 'open'), fixed = mistakes.filter((m) => m.status === 'corrected')
  const due = reviews.filter((r) => !r.done)
  const trend = [0.42, 0.47, 0.5, 0.56, 0.6, 0.63, mastered.length / SKILLS.length + 0.35]
  const assessedSurahs = [{ n: 1, name: 'الفاتحة', v: 0.78, at: assessments[0]?.at?.slice(0, 10) || '2026-11-30' }, { n: 113, name: 'الفلق', v: 0.7, at: '2026-11-22' }, { n: 112, name: 'الإخلاص', v: 0.86, at: '2026-11-15' }]

  return (
    <Page>
      <header className="px-5 pt-5 flex items-start justify-between">
        <div><p className="eyebrow">ملف الإتقان الشخصي</p><h1 className="text-2xl font-semibold mt-1">إتقاني</h1><p className="text-sm text-[var(--color-ink-2)] mt-1">مؤشرات أداء تعليمي فقط — لا تقيس قدراً ولا أجراً.</p></div>
        <button onClick={() => nav('/settings')} className="w-10 h-10 rounded-full card grid place-items-center" aria-label="الإعدادات"><Settings size={18} /></button>
      </header>

      <div className="px-5 mt-4">
        <div className="card-brand p-5 grain">
          <div className="flex items-center gap-4">
            <Ring value={mastered.length / SKILLS.length} size={76} tone="var(--color-gold)" track="rgba(255,255,255,.18)"><span className="text-base font-semibold tabular">{ar(Math.round((mastered.length / SKILLS.length) * 100))}٪</span></Ring>
            <div className="flex-1"><p className="text-[11px] opacity-75">المؤشر التعليمي الحالي</p><p className="text-lg font-semibold">المرحلة {ar(profile.stage + 1)}: {STAGES[profile.stage]}</p><p className="text-xs opacity-80 mt-0.5">{ar(mastered.length)} مهارة متقنة · {ar(human.length)} مؤكدة بشرياً · {ar(assessedCount)}/{ar(SKILLS.length)} مُقيَّمة</p></div>
          </div>
          <div className="mt-4 flex items-center gap-3"><Sparkline points={trend} w={160} h={34} tone="#DCCFA8" /><div className="text-xs opacity-85"><p className="flex items-center gap-1"><TrendingUp size={13} /> تقدم ٧ أسابيع</p><p className="opacity-70">السابق ← الحالي</p></div></div>
        </div>
      </div>

      <Section title="مواظبتك" action={`${ar(profile.streak)} يوم متتالٍ`} onAction={() => {}}>
        <Card>
          <div className="flex items-center gap-2 mb-3"><Flame size={16} className="text-[var(--color-gold-600)]" /><p className="text-sm font-medium">{ar(profile.streak)} يوم متتالٍ · {ar(profile.weekMinutes.reduce((a, b) => a + b, 0))} دقيقة هذا الأسبوع</p></div>
          <Heatmap sessions={sessions} />
        </Card>
      </Section>

      <Section title="سجل الحفظ" action="اختبرني" onAction={() => nav('/test')}>
        <Card>
          {hifz.red + hifz.orange + hifz.yellow + hifz.green === 0 ? (
            <p className="text-sm text-[var(--color-ink-2)] leading-relaxed">لم تقرأ من الذاكرة بعد. جرّب <button onClick={() => nav('/quran/112?mode=hidden')} className="underline">التسميع</button> أو <button onClick={() => nav('/test')} className="underline">اختبار الحفظ</button>؛ الكلمات التي تتعثر فيها تُلوَّن على المصحف حتى تتقنها.</p>
          ) : (
            <>
              <div className="grid grid-cols-4 gap-2 text-center">{[['red', 'تتعثر'], ['orange', 'متوسطة'], ['yellow', 'عابرة'], ['green', 'تحسّنت']].map(([l, t]) => <div key={l} className={`rounded-xl py-2 lvl-${l}`}><p className="font-semibold tabular text-sm">{ar(hifz[l])}</p><p className="text-[10px]">{t}</p></div>)}</div>
              <div className="mt-3 flex flex-wrap gap-1.5">{Object.entries(hifz.bySurah).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([sn, c]) => <button key={sn} onClick={() => nav(`/quran/${sn}`)} className="chip !text-[10px]">{sname(Number(sn))} · {ar(c)}</button>)}</div>
              <p className="text-[11px] text-[var(--color-ink-3)] mt-2">اللون يبهت مع كل تلاوة صحيحة في جلسة منفصلة، ويُزال بعد اكتمالها. تُحتسب جلسات التسميع والاختبار فقط.</p>
            </>
          )}
        </Card>
      </Section>

      <Section title="أهدافي" action="هدف جديد" onAction={() => setGoalSheet(true)}>
        {goals.length === 0 ? <Card className="text-sm text-[var(--color-ink-2)]">لا أهداف بعد. مثلاً: «مراجعة الكهف كل أسبوع» أو «تسميع الملك يومياً».</Card> : (
          <div className="flex flex-col gap-2">{goals.map((goal) => { const n = goalProgress(goal); return (
            <Card key={goal.id} className="flex items-center gap-3">
              <span className={`w-10 h-10 rounded-xl grid place-items-center ${n > 0 ? 'bg-[var(--color-sage-100)] text-[var(--color-brand)]' : 'bg-[var(--color-surface-2)] text-[var(--color-ink-3)]'}`}><Target size={18} /></span>
              <span className="flex-1 min-w-0"><span className="block text-sm font-medium">{goal.kind === 'review' ? 'مراجعة' : goal.kind === 'read' ? 'قراءة' : 'تسميع'} {sname(goal.surah)} · {goal.cadence === 'day' ? 'يومياً' : 'أسبوعياً'}</span><span className="block text-[11px] text-[var(--color-ink-3)]">{n > 0 ? `أُنجز هذه ${goal.cadence === 'day' ? 'اليوم' : 'الأسبوع'} (${ar(n)} جلسة)` : `لم يُنجز بعد هذا ${goal.cadence === 'day' ? 'اليوم' : 'الأسبوع'}`}</span></span>
              <button onClick={() => nav(`/quran/${goal.surah}${goal.kind === 'hifz' ? '?mode=hidden' : goal.kind === 'review' ? '?mode=follow' : ''}`)} className="chip chip-brand !text-[10px]">ابدأ</button>
              <button onClick={() => removeGoal(goal.id)} className="text-[var(--color-ink-3)]" aria-label="حذف"><Trash2 size={14} /></button>
            </Card>) })}</div>
        )}
      </Section>

      {sessions.length > 0 && (
        <Section title="آخر الجلسات">
          <Card className="divide-y divide-[var(--color-line)] !py-1">{sessions.slice(0, 6).map((x) => (
            <div key={x.id || x.at} className="py-2.5 flex items-center gap-3 text-sm">
              <span className="w-8 h-8 rounded-lg bg-[var(--color-surface-2)] grid place-items-center text-[var(--color-ink-2)]">{x.mode === 'hidden' ? <EyeOff size={14} /> : x.mode === 'test' ? <ListChecks size={14} /> : <Ear size={14} />}</span>
              <span className="flex-1 min-w-0"><span className="block">{x.mode === 'test' ? `اختبار · ${ar(x.correct)}/${ar(x.questions)} صحيحة` : `${x.mode === 'hidden' ? 'تسميع' : 'متابعة'} ${sname(x.surah)}`}</span><span className="block text-[11px] text-[var(--color-ink-3)]">{x.at.slice(0, 10)} · {ar(x.ok)} صحيحة · {ar(x.missed + (x.peeked || 0))} للمراجعة</span></span>
            </div>))}</Card>
        </Section>
      )}

      <Section title="الأبعاد السبعة">
        <Card>
          <Radar dims={dims} values={dims.map((d) => d.value)} prev={prev} />
          <div className="mt-2 flex flex-col gap-1.5">
            {dims.map((d) => <div key={d.id} className="flex items-center gap-2 text-xs"><span className="w-24 truncate">{d.name}</span><Bar className="flex-1" h={5} value={d.value || 0} tone={d.value == null ? 'var(--color-line)' : 'var(--color-brand)'} /><span className="w-10 text-left tabular text-[var(--color-ink-3)]">{d.value == null ? '—' : `${ar(Math.round(d.value * 100))}٪`}</span><span className="w-14 text-[10px] text-[var(--color-ink-3)]">تغطية {ar(Math.round(d.coverage * 100))}٪</span></div>)}
          </div>
          <div className="mt-3 flex gap-2 flex-wrap"><Chip><span className="w-3 h-[2px] bg-[var(--color-gold)] border-t border-dashed" /> الأداء السابق</Chip><Chip tone="brand">الحالي</Chip><Demo>بيانات تجريبية</Demo></div>
          <p className="text-[11px] text-[var(--color-ink-3)] mt-2">الأبعاد التي لم تُقيَّم بعد تُعرض بعلامة «؟» ولا تُعطى قيمة.</p>
        </Card>
      </Section>

      <div className="px-5 mt-6 grid grid-cols-2 gap-3">
        <Card onClick={() => nav('/mastery/letters')} className="flex flex-col gap-2"><Grid3X3 size={20} className="text-[var(--color-brand)] dark:text-[#9CCDB9]" /><p className="text-sm font-medium">إتقان الحروف</p><p className="text-[11px] text-[var(--color-ink-3)]">شبكة الحروف الـ٢٨</p></Card>
        <Card onClick={() => nav('/mastery/mistakes')} className="flex flex-col gap-2"><History size={20} className="text-[var(--color-brand)] dark:text-[#9CCDB9]" /><p className="text-sm font-medium">سجل الأخطاء</p><p className="text-[11px] text-[var(--color-ink-3)]">{ar(open.length)} مفتوحة · {ar(fixed.length)} صُحّحت</p></Card>
      </div>

      <Section title="أحكام التجويد — إتقان كل حكم" action="المنهج" onAction={() => nav('/academy/tajweed')}>
        <Card className="divide-y divide-[var(--color-line)]">
          {ALL_RULES.slice(0, 8).map((r) => { const st = skills[skillForRule(r.id)]; return <button key={r.id} onClick={() => nav(`/mastery/skill/${skillForRule(r.id)}`)} className="w-full py-2.5 flex items-center gap-3 text-right"><span className="flex-1 text-sm">{r.name}</span><Bar className="w-20" h={4} value={st?.confidence || 0} /><StateChip state={st?.state || 'unassessed'} /></button> })}
        </Card>
      </Section>

      <Section title="الأداء المقيَّم على مستوى السور">
        <div className="flex flex-col gap-2">{assessedSurahs.map((s) => <Card key={s.n} onClick={() => nav(`/quran/${s.n}`)} className="flex items-center gap-3"><span className="w-10 h-10 rounded-xl bg-[var(--color-surface-2)] grid place-items-center quran">{ar(s.n)}</span><div className="flex-1"><p className="text-sm font-medium quran">{s.name}</p><Bar className="mt-1.5" h={4} value={s.v} /></div><span className="text-xs tabular text-[var(--color-ink-3)]">{ar(Math.round(s.v * 100))}٪ · {s.at}</span></Card>)}</div>
      </Section>

      <Section title="مهارات تستحق المراجعة">
        {due.length ? due.map((r) => <Card key={r.id} onClick={() => nav('/session')} className="flex items-center gap-3 !py-3 mb-2"><span className="flex-1 text-sm">{SKILL_BY_ID[r.skill]?.name}</span><Chip tone="gold">{relDay(r.due)}</Chip></Card>) : <p className="text-sm text-[var(--color-ink-3)]">لا مراجعات مجدولة.</p>}
      </Section>

      <Section title="المؤكدة بشرياً">
        <Card className="flex items-center gap-3"><UserCheck size={20} className="text-[var(--color-brand)] dark:text-[#9CCDB9]" /><div className="flex-1"><p className="text-sm font-medium">{ar(human.length)} مهارة أكدها معلّم</p><p className="text-[11px] text-[var(--color-ink-3)]">{human.map((s) => s.name).join('، ') || '—'}</p></div><button onClick={() => nav('/teacher')} className="text-xs text-[var(--color-brand)] flex items-center">اطلب مراجعة <ChevronLeft size={13} /></button></Card>
      </Section>

      <Section title="الدروس المكتملة">
        <Card><p className="text-sm">{ar(Object.values(lessons).filter((l) => l.completed).length)} دروس مكتملة · {ar(Object.values(lessons).filter((l) => !l.completed).length)} قيد التقدم</p><p className="text-[11px] text-[var(--color-ink-3)] mt-1">إكمال الدرس لا يعني إتقان المهارة؛ الإتقان يُثبت بالتقييم العملي.</p></Card>
      </Section>
      <div className="h-2" />
      <Sheet open={goalSheet} onClose={() => setGoalSheet(false)} title="هدف جديد">
        <p className="text-xs font-semibold text-[var(--color-ink-3)] mb-2">النوع</p>
        <div className="flex gap-1 bg-[var(--color-surface-2)] p-1 rounded-full">{[['hifz', 'تسميع'], ['review', 'مراجعة'], ['read', 'قراءة']].map(([k, t]) => <button key={k} onClick={() => setG({ ...g, kind: k })} className={`flex-1 py-1.5 rounded-full text-xs font-medium ${g.kind === k ? 'bg-[var(--color-surface)] shadow-sm' : 'text-[var(--color-ink-3)]'}`}>{t}</button>)}</div>
        <p className="text-xs font-semibold text-[var(--color-ink-3)] mt-4 mb-2">السورة</p>
        <select value={g.surah} onChange={(e) => setG({ ...g, surah: Number(e.target.value) })} className="w-full text-sm bg-[var(--color-surface-2)] rounded-xl px-3 py-2 outline-none">{list.map((x) => <option key={x.n} value={x.n}>{ar(x.n)} · {x.name}</option>)}</select>
        <p className="text-xs font-semibold text-[var(--color-ink-3)] mt-4 mb-2">التكرار</p>
        <div className="flex gap-1 bg-[var(--color-surface-2)] p-1 rounded-full">{[['day', 'يومياً'], ['week', 'أسبوعياً']].map(([k, t]) => <button key={k} onClick={() => setG({ ...g, cadence: k })} className={`flex-1 py-1.5 rounded-full text-xs font-medium ${g.cadence === k ? 'bg-[var(--color-surface)] shadow-sm' : 'text-[var(--color-ink-3)]'}`}>{t}</button>)}</div>
        <button onClick={() => { addGoal(g); setGoalSheet(false) }} className="btn btn-primary w-full mt-5"><Plus size={16} /> أضف الهدف</button>
      </Sheet>
    </Page>
  )
}
