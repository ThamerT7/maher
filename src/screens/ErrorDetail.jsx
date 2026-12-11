import React, { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { MapPin, AlertCircle, HeartHandshake, Wrench, Dumbbell, GraduationCap, TrendingUp, ChevronLeft, UserCheck } from 'lucide-react'
import { Page } from '../components/Shell.jsx'
import { TopBar, Demo, Chip, Card } from '../components/ui.jsx'
import AudioButton from '../components/AudioButton.jsx'
import Mouth from '../components/Mouth.jsx'
import { FATIHA_FINDINGS, CATEGORIES } from '../engines/assessment.js'
import { lessonForSkill } from '../data/lessons.js'
import { Ear } from 'lucide-react'
import { LESSONS } from '../data/lessons.js'
import { letter as L } from '../data/letters.js'
import { wordAudioUrl } from '../lib/quran.js'
import { useStore } from '../store/useStore.js'
import { ar, cx } from '../lib/format.js'

export default function ErrorDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const assessments = useStore((s) => s.assessments)
  const f = useMemo(() => {
    const demo = FATIHA_FINDINGS.find((x) => x.id === id); if (demo) return demo
    try { const last = JSON.parse(sessionStorage.getItem('maher-last-result')); const hit = last?.findings?.find((x) => x.id === id); if (hit) return hit } catch {}
    for (const a of assessments) { const hit = a.result?.findings?.find((x) => x.id === id); if (hit) return hit }
    return null
  }, [id, assessments])
  const skill = useStore((s) => (f?.skill ? s.skills[f.skill] : null))
  const lesson = f?.lesson ? LESSONS[f.lesson] : f?.skill ? lessonForSkill(f.skill) : null
  const l = f?.letter ? L(f.letter) : null
  const wordIdx = f?.i ?? 0
  if (!f) return <Page><TopBar title="تفصيل الملاحظة" /><p className="p-6 text-sm">غير موجود</p></Page>
  const improved = skill && ['reinforcing', 'aiMastery', 'humanMastery'].includes(skill.state)
  const steps = [
    ['أين؟', f.where, MapPin], ['ما المشكلة؟', f.what, AlertCircle], ['لماذا يهم؟', f.why, HeartHandshake], ['كيف أصححها؟', f.how, Wrench], ['ماذا أتدرب؟', f.practice, Dumbbell],
  ]
  return (
    <Page>
      <TopBar title={f.title} sub={CATEGORIES[f.category]} right={f.demo ? <Demo>محاكاة</Demo> : <Chip tone="brand" className="!text-[10px]"><Ear size={11} /> دليل سمعي</Chip>} />
      <div className="px-5">
        <div className="card p-5 text-center pattern">
          <p className="quran text-5xl leading-[1.7]">{f.word}</p>
          <p className="text-xs text-[var(--color-ink-3)]">سورة {ar(f.surah)} · آية {ar(f.ayah)}</p>
          <div className="mt-3 flex items-center justify-center gap-3">
            <AudioButton url={wordAudioUrl(f.surah, f.ayah, wordIdx)} label="النطق الموثّق" />
            <span className="text-xs text-[var(--color-ink-2)]">النطق الموثّق للكلمة</span>
          </div>
          <div className="mt-3 flex justify-center gap-2 flex-wrap">
            <Chip tone={f.confidence >= 0.7 ? 'rose' : 'amber'}>{f.confidence >= 0.7 ? 'ثقة عالية' : 'غير مؤكد'} · {ar(Math.round(f.confidence * 100))}٪</Chip>
            <Chip tone={f.severity === 'major' ? 'rose' : ''}>{f.severity === 'major' ? 'خطأ جليّ' : 'دقّة أداء'}</Chip>
          </div>
        </div>
        {f.demo && <div className="card p-3 mt-3 flex items-start gap-2 text-xs text-[var(--color-ink-2)] border-dashed"><AlertCircle size={15} className="shrink-0 mt-0.5 text-[var(--color-amber)]" /><span>مثال توضيحي <b>محاكى</b>: يمثّل شكل تحليل المخارج من محرك معتمد، وليس مستخرجاً من صوتك.</span></div>}
        {f.evidence && <div className="card p-3 mt-3 flex items-start gap-2 text-xs text-[var(--color-ink-2)]"><Ear size={15} className="shrink-0 mt-0.5 text-[var(--color-brand)]" /><span><b>الدليل:</b> {f.evidence}</span></div>}

        {l && (
          <div className="card p-4 mt-3">
            <div className="flex items-center justify-between"><p className="text-sm font-semibold">المخرج المطلوب</p><button onClick={() => nav(`/academy/makharij/${l.ch}`)} className="text-xs text-[var(--color-brand)] flex items-center">استكشف الحرف <ChevronLeft size={14} /></button></div>
            <Mouth point={l.point} compact />
          </div>
        )}

        <ol className="mt-4 flex flex-col gap-2">
          {steps.map(([t, text, Icon], i) => (
            <li key={t} className="card p-4 flex gap-3">
              <span className="w-9 h-9 rounded-xl bg-[var(--color-surface-2)] grid place-items-center shrink-0 text-[var(--color-brand)] dark:text-[#9CCDB9]"><Icon size={17} /></span>
              <div><p className="text-xs font-semibold text-[var(--color-ink-3)]">{ar(i + 1)}. {t}</p><p className="text-sm mt-0.5 leading-relaxed">{text}</p></div>
            </li>
          ))}
          {lesson && (
            <li className="card p-4 flex gap-3 items-center cursor-pointer" onClick={() => nav(`/lesson/${lesson.id}`)}>
              <span className="w-9 h-9 rounded-xl bg-[var(--color-brand)] text-white grid place-items-center shrink-0"><GraduationCap size={17} /></span>
              <div className="flex-1"><p className="text-xs font-semibold text-[var(--color-ink-3)]">{ar(6)}. الدرس ذو الصلة</p><p className="text-sm font-medium mt-0.5">{lesson.title} · {ar(lesson.minutes)} دقائق</p></div><ChevronLeft size={18} className="text-[var(--color-ink-3)]" />
            </li>
          )}
          <li className={cx('card p-4 flex gap-3', improved && 'border-[var(--color-sage)]')}>
            <span className={cx('w-9 h-9 rounded-xl grid place-items-center shrink-0', improved ? 'bg-[var(--color-sage-100)] text-[var(--color-brand)]' : 'bg-[var(--color-surface-2)] text-[var(--color-ink-3)]')}><TrendingUp size={17} /></span>
            <div><p className="text-xs font-semibold text-[var(--color-ink-3)]">{ar(7)}. هل ثبت التحسن؟</p><p className="text-sm mt-0.5">{improved ? `نعم — حالة المهارة الآن: قيد التثبيت، بثقة ${ar(Math.round((skill.confidence || 0) * 100))}٪ من ${ar(skill.evidence)} أدلة.` : 'ليس بعد. يُثبت التحسن بعد الدرس والتطبيق في كلمات مختلفة، ثم إعادة التقييم.'}</p></div>
          </li>
        </ol>

        <div className="mt-5 grid grid-cols-2 gap-2">
          {lesson ? <button onClick={() => nav(`/lesson/${lesson.id}`)} className="btn btn-primary text-sm">ابدأ الدرس</button> : l ? <button onClick={() => nav(`/academy/makharij/${l.ch}`)} className="btn btn-primary text-sm">درس الحرف</button> : <button onClick={() => nav(`/coach?surah=${f.surah}&ayah=${f.ayah}&word=${f.i ?? 0}`)} className="btn btn-primary text-sm">تدرّب على الكلمة</button>}
          <button onClick={() => nav('/teacher')} className="btn btn-ghost text-sm"><UserCheck size={15} /> مراجعة بشرية</button>
        </div>
        {f.uncertain && <p className="text-[11px] text-[var(--color-ink-3)] mt-3 leading-relaxed">هذه الملاحظة بثقة منخفضة؛ لم تُسجَّل في ملفك. إن تكررت في تلاوة أخرى سنقترح درساً، ويمكنك إرسالها لمعلّم الآن.</p>}
      </div>
    </Page>
  )
}
