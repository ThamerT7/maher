import React from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCircle2, Circle, ChevronLeft, GraduationCap, Mic, RotateCcw, BookOpen, Repeat } from 'lucide-react'
import { Page } from '../components/Shell.jsx'
import { TopBar, Card, Chip, Ring, Demo } from '../components/ui.jsx'
import { useStore } from '../store/useStore.js'
import { dailySession } from '../engines/recommend.js'
import { SKILL_BY_ID } from '../data/skills.js'
import { lessonForSkill } from '../data/lessons.js'
import { ar, relDay } from '../lib/format.js'

const ICONS = { lesson: GraduationCap, drill: Mic, review: RotateCcw, recite: BookOpen, reinforce: Repeat }

export default function Session() {
  const nav = useNavigate()
  const state = useStore()
  const { profile, reviews, completeReview } = state
  const s = dailySession(state)
  const done = s.items.filter((i) => i.done).length
  const due = reviews.filter((r) => !r.done)
  return (
    <Page>
      <TopBar title="جلسة اليوم" sub={`${ar(profile.dailyMinutes)} دقائق · مبنية على أخطائك الفعلية`} right={<Demo>توصيات محاكاة</Demo>} />
      <div className="px-5">
        <div className="card-brand p-5 grain flex items-center gap-4">
          <Ring value={s.items.length ? done / s.items.length : 0} size={68} tone="var(--color-gold)" track="rgba(255,255,255,.2)"><span className="text-sm font-semibold tabular">{ar(done)}/{ar(s.items.length)}</span></Ring>
          <div><p className="display text-xl">رحلتك اليوم</p><p className="text-sm opacity-80 mt-0.5">{s.minutes ? `${ar(s.minutes)} دقائق تقريباً` : ''} · نبدأ بأعلى فرصة للتحسن</p></div>
        </div>
        <ol className="mt-4 flex flex-col gap-2">
          {s.items.map((it, i) => { const Icon = ICONS[it.kind] || Circle; return (
            <Card key={it.title} onClick={() => nav(it.to)} className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-[var(--color-surface-2)] grid place-items-center text-[var(--color-brand)] dark:text-[#9CCDB9]"><Icon size={18} /></span>
              <div className="flex-1"><p className="text-sm font-medium">{it.title}</p><p className="text-[11px] text-[var(--color-ink-3)]">{{ lesson: 'درس مصغّر', drill: 'تمرين نطق مركّز', review: 'إعادة تقييم مجدولة', recite: 'تلاوة قصيرة مع تصحيح', reinforce: 'مراجعة مهارة سابقة' }[it.kind]} · {ar(it.minutes)} د</p></div>
              {it.done ? <CheckCircle2 size={20} className="text-[var(--color-brand)]" /> : <ChevronLeft size={18} className="text-[var(--color-ink-3)]" />}
            </Card>
          ) })}
        </ol>

        {due.length > 0 && (
          <div className="mt-6">
            <p className="text-sm font-semibold mb-2">مراجعات مجدولة (تكرار متباعد)</p>
            {due.map((r) => { const l = lessonForSkill(r.skill); return (
              <Card key={r.id} className="mb-2">
                <div className="flex items-center gap-3"><RotateCcw size={16} className="text-[var(--color-gold-600)]" /><span className="flex-1 text-sm font-medium">{SKILL_BY_ID[r.skill]?.name}</span><Chip tone="gold">{relDay(r.due)}</Chip></div>
                <p className="text-[11px] text-[var(--color-ink-3)] mt-1">يُعاد التقييم بكلمات مختلفة عن التي تدربت عليها، للتحقق من انتقال المهارة.</p>
                <div className="mt-2 flex gap-2">
                  <button onClick={() => nav(l ? `/lesson/${l.id}?stage=master` : '/coach')} className="btn btn-primary !py-1.5 text-xs flex-1">ابدأ إعادة التقييم</button>
                  <button onClick={() => completeReview(r.id, true)} className="btn btn-ghost !py-1.5 text-xs" title="محاكاة اجتياز">محاكاة: اجتاز</button>
                </div>
              </Card>
            ) })}
          </div>
        )}
        <p className="text-[11px] text-[var(--color-ink-3)] mt-4 mb-4 leading-relaxed">مبادئ الجلسة: تعلم بالإتقان، تدريب متعمد، تكرار متباعد، استرجاع، ونقل مهارة. الجلسة تتغير يومياً بحسب ما يرصده التقييم.</p>
      </div>
    </Page>
  )
}
