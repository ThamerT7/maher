import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, GitCompare } from 'lucide-react'
import { Page } from '../components/Shell.jsx'
import { TopBar, Chip, Card, Section, StateChip } from '../components/ui.jsx'
import Mouth, { AreaLegend } from '../components/Mouth.jsx'
import { AREAS, POINTS, LETTERS, PAIRS } from '../data/letters.js'
import { useStore } from '../store/useStore.js'
import { ar, cx } from '../lib/format.js'

const letterSkill = { 'ض': 'mk-dad', 'ق': 'mk-lisan-aqsa', 'ك': 'mk-lisan-aqsa', 'ج': 'mk-lisan-wasat', 'ش': 'mk-lisan-wasat', 'ي': 'mk-lisan-wasat', 'ء': 'mk-halq', 'ه': 'mk-halq', 'ع': 'mk-halq', 'ح': 'mk-halq', 'غ': 'mk-halq', 'خ': 'mk-halq', 'ل': 'mk-lam-nun-ra', 'ن': 'mk-lam-nun-ra', 'ر': 'mk-lam-nun-ra', 'ط': 'mk-nat', 'د': 'mk-nat', 'ت': 'mk-nat', 'ص': 'mk-safir', 'س': 'mk-safir', 'ز': 'mk-safir', 'ظ': 'mk-lathawi', 'ذ': 'mk-lathawi', 'ث': 'mk-lathawi', 'ف': 'mk-shafatan', 'ب': 'mk-shafatan', 'م': 'mk-shafatan', 'و': 'mk-shafatan', 'ا': 'mk-jawf' }
export { letterSkill }

export default function Makharij() {
  const nav = useNavigate()
  const skills = useStore((s) => s.skills)
  const [area, setArea] = useState(null)
  const [point, setPoint] = useState(null)
  const p = point ? POINTS[point] : null
  const lettersAt = point ? LETTERS.filter((l) => l.point === point) : area ? LETTERS.filter((l) => POINTS[l.point].area === area) : LETTERS
  return (
    <Page>
      <TopBar title="معمل المخارج" sub="٥ مواضع عامة · ١٧ مخرجاً خاصاً" />
      <div className="px-5">
        <div className="card p-3 pattern">
          <Mouth point={point} area={area} onPoint={(id) => { setPoint(id); setArea(POINTS[id].area) }} />
          <div className="px-1 pb-1"><AreaLegend active={area} onPick={(a) => { setArea(area === a ? null : a); setPoint(null) }} /></div>
        </div>
        <div className="card p-4 mt-3 min-h-[92px]">
          {p ? (<><p className="text-xs font-semibold text-[var(--color-ink-3)]">{AREAS.find((a) => a.id === p.area).name}</p><p className="font-semibold text-sm mt-0.5">{p.name}</p><p className="text-xs text-[var(--color-ink-2)] mt-1 leading-relaxed">{p.desc}</p></>)
            : area ? (<><p className="font-semibold text-sm">{AREAS.find((a) => a.id === area).name}</p><p className="text-xs text-[var(--color-ink-2)] mt-1 leading-relaxed">{AREAS.find((a) => a.id === area).desc}</p><p className="text-[11px] text-[var(--color-ink-3)] mt-1">اضغط على نقطة في الرسم لعرض مخرج بعينه.</p></>)
            : (<><p className="font-semibold text-sm">اختر موضعاً أو نقطة</p><p className="text-xs text-[var(--color-ink-2)] mt-1 leading-relaxed">الرسم تخطيطي توضيحي. كل حرف له مخرج محدد؛ اضغط على حرف أدناه لاستكشافه بالصوت والصورة والتدريب.</p></>)}
        </div>
      </div>

      <Section title={point ? 'حروف هذا المخرج' : area ? 'حروف هذا الموضع' : 'الحروف'}>
        <div className="grid grid-cols-5 gap-2">
          {lettersAt.map((l) => { const st = skills[letterSkill[l.ch]]?.state; const hero = l.ch === 'ض'; return (
            <button key={l.ch} onClick={() => nav(`/academy/makharij/${l.ch}`)} className={cx('card aspect-square grid place-items-center relative', hero && 'ring-2 ring-[var(--color-gold)]')}>
              <span className="quran text-3xl">{l.ch}</span>
              <span className={cx('absolute bottom-1.5 w-1.5 h-1.5 rounded-full', ['aiMastery', 'humanMastery'].includes(st) ? 'bg-[var(--color-brand)]' : st === 'reinforcing' ? 'bg-[var(--color-gold)]' : ['needsPractice', 'review'].includes(st) ? 'bg-[var(--color-rose)]' : st === 'learning' ? 'bg-[var(--color-sage)]' : 'bg-[var(--color-line)]')} />
            </button>
          ) })}
        </div>
      </Section>

      <Section title="تمارين المقارنة" action="الكل">
        <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 pb-2">
          {PAIRS.map((pr) => <button key={pr.id} onClick={() => nav(`/academy/compare/${pr.id}`)} className="card shrink-0 p-3 w-32 text-right"><p className="quran text-2xl text-center">{pr.a} / {pr.b}{pr.c ? ` / ${pr.c}` : ''}</p><p className="text-[11px] text-[var(--color-ink-3)] mt-1 flex items-center gap-1"><GitCompare size={11} /> {pr.title}</p></button>)}
        </div>
      </Section>
      <p className="px-5 mt-4 text-[11px] text-[var(--color-ink-3)] leading-relaxed">المرجع: المقدمة الجزرية ومخارج حفص المعتمدة. الرسوم التشريحية والصوتية بحاجة إلى مراجعة مختصين قبل الاستخدام الإنتاجي.</p>
    </Page>
  )
}
