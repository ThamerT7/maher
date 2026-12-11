import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { Page } from '../components/Shell.jsx'
import { TopBar, Sheet, Chip, StateChip, Bar, Demo } from '../components/ui.jsx'
import Sparkline from '../components/Sparkline.jsx'
import { LETTERS, POINTS, SIFAT_NAMES } from '../data/letters.js'
import { letterSkill } from './Makharij.jsx'
import { SKILL_BY_ID } from '../data/skills.js'
import { lessonForSkill } from '../data/lessons.js'
import { useStore } from '../store/useStore.js'
import { ar, cx } from '../lib/format.js'

const BG = { aiMastery: 'bg-[var(--color-brand)] text-white', humanMastery: 'bg-[var(--color-brand)] text-white ring-2 ring-[var(--color-gold)]', reinforcing: 'bg-[#F1EAD2] text-[#6E5E2E] dark:bg-[rgba(197,180,134,.25)] dark:text-[var(--color-gold-300)]', learning: 'bg-[var(--color-sage-100)] text-[#3E5A4B] dark:bg-[rgba(120,153,135,.25)] dark:text-[#B6CEC1]', needsPractice: 'bg-[var(--color-amber-100)] text-[#7A5218] dark:bg-[rgba(201,141,60,.22)] dark:text-[#EBC58A]', review: 'bg-[var(--color-rose-100)] text-[#8E4A41] dark:bg-[rgba(180,101,91,.22)] dark:text-[#E7A79F]', unassessed: 'bg-[var(--color-surface)] border border-[var(--color-line)] text-[var(--color-ink-3)]' }

export default function Alphabet() {
  const nav = useNavigate()
  const { skills, mistakes } = useStore()
  const [sel, setSel] = useState(null)
  const l = sel ? LETTERS.find((x) => x.ch === sel) : null
  const sk = l ? skills[letterSkill[l.ch]] : null
  const ms = l ? mistakes.filter((m) => m.letter === l.ch) : []
  const lesson = l ? lessonForSkill(letterSkill[l.ch]) : null
  return (
    <Page>
      <TopBar title="شبكة إتقان الحروف" sub="حالة كل حرف بحسب تقييمك الفعلي" right={<Demo>بيانات تجريبية</Demo>} />
      <div className="px-5">
        <div className="grid grid-cols-6 gap-2">
          {LETTERS.map((x) => { const st = skills[letterSkill[x.ch]]?.state || 'unassessed'; return <button key={x.ch} onClick={() => setSel(x.ch)} className={cx('aspect-square rounded-2xl grid place-items-center quran text-3xl transition active:scale-95 relative', BG[st])}>{x.ch}{mistakes.some((m) => m.letter === x.ch && m.status === 'open') && <span className="absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[var(--color-rose)]" />}</button> })}
        </div>
        <div className="card p-3 mt-4 flex flex-wrap gap-x-3 gap-y-1.5 text-[10.5px]">
          {[['aiMastery', 'إتقان آلي'], ['humanMastery', 'مؤكد بشرياً'], ['reinforcing', 'قيد التثبيت'], ['learning', 'قيد التعلم'], ['needsPractice', 'تحتاج تدريباً'], ['review', 'مراجعة'], ['unassessed', 'لم يُقيَّم']].map(([k, v]) => <span key={k} className="flex items-center gap-1"><span className={cx('w-3 h-3 rounded', BG[k])} />{v}</span>)}
        </div>
        <p className="text-[11px] text-[var(--color-ink-3)] mt-3">حالة الحرف مستمدة من مهارة مخرجه. النقطة الحمراء: خطأ مفتوح مرتبط بالحرف.</p>
      </div>
      <Sheet open={!!l} onClose={() => setSel(null)} title={l ? `حرف ${l.name}` : ''}>
        {l && (
          <div>
            <div className="flex items-center gap-4"><span className="quran text-6xl leading-none text-[var(--color-brand)] dark:text-[#9CCDB9]">{l.ch}</span><div className="flex-1"><StateChip state={sk?.state || 'unassessed'} /><p className="text-xs text-[var(--color-ink-3)] mt-1.5">{POINTS[l.point].name}</p>{sk?.evidence ? <p className="text-[11px] text-[var(--color-ink-3)]">ثقة {ar(Math.round(sk.confidence * 100))}٪ من {ar(sk.evidence)} أدلة</p> : <p className="text-[11px] text-[var(--color-ink-3)]">لا أدلة تقييم بعد</p>}</div></div>
            {sk?.history?.length > 1 && <div className="mt-4 card p-3"><p className="text-xs font-semibold text-[var(--color-ink-3)] mb-1">سجل الأداء</p><Sparkline points={sk.history.map((h) => h[1])} w={300} h={44} /></div>}
            <div className="mt-4"><p className="text-xs font-semibold text-[var(--color-ink-3)] mb-1.5">الأخطاء الشائعة</p><ul className="text-sm space-y-1">{l.mistakes.map((m) => <li key={m}>• {m}</li>)}</ul></div>
            {ms.length > 0 && <div className="mt-3"><p className="text-xs font-semibold text-[var(--color-ink-3)] mb-1.5">أخطاؤك المرصودة</p>{ms.map((m) => <div key={m.id} className="card p-3 flex items-center gap-2 mb-1.5"><span className="flex-1 text-sm">{m.title}</span><Chip tone={m.status === 'open' ? 'rose' : 'sage'}>{m.status === 'open' ? `${ar(m.count)}× مفتوح` : 'صُحّح'}</Chip></div>)}</div>}
            <div className="mt-3"><p className="text-xs font-semibold text-[var(--color-ink-3)] mb-1.5">أمثلة قرآنية</p><div className="flex flex-wrap gap-1.5">{l.examples.map((w) => <span key={w} className="chip quran !text-base">{w}</span>)}</div></div>
            <div className="mt-5 grid grid-cols-2 gap-2"><button onClick={() => nav(lesson ? `/lesson/${lesson.id}` : `/academy/makharij/${l.ch}`)} className="btn btn-primary text-sm">{lesson ? 'الدرس التفاعلي' : 'استكشف الحرف'}</button><button onClick={() => nav(`/academy/makharij/${l.ch}`)} className="btn btn-ghost text-sm">تدرّب <ChevronLeft size={14} /></button></div>
          </div>
        )}
      </Sheet>
    </Page>
  )
}
