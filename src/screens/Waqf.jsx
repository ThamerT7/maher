import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCircle2, XCircle, ChevronLeft } from 'lucide-react'
import { Page } from '../components/Shell.jsx'
import { TopBar, Card, Chip } from '../components/ui.jsx'
import QuranText from '../components/QuranText.jsx'
import { WAQF_SIGNS, WAQF_SCENARIOS } from '../data/tajweed.js'
import { useSurah } from '../hooks/useSurah.js'
import { ar, cx } from '../lib/format.js'

export default function Waqf() {
  const nav = useNavigate()
  const surah = useSurah(1)
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState(null)
  const [score, setScore] = useState(0)
  const sc = WAQF_SCENARIOS[i]
  const pick = (k) => { if (picked != null) return; setPicked(k); if (k === sc.answer) setScore(score + 1) }
  return (
    <Page>
      <TopBar title="الوقف والابتداء" sub="أين تقف، ومن أين تبدأ" />
      <div className="px-5">
        <Card><p className="text-sm leading-relaxed">الوقف ليس استراحة نَفَس فحسب؛ هو قرار معنى. الوقف في غير موضعه قد يُوهم خلاف المراد، والابتداء في غير موضعه كذلك. تعلّم علامات المصحف أولاً، ثم درّب حسّك بالمعنى.</p></Card>

        <p className="text-xs font-semibold text-[var(--color-ink-3)] mt-5 mb-2">علامات الوقف في المصحف</p>
        <div className="grid grid-cols-2 gap-2">
          {WAQF_SIGNS.map((s) => <div key={s.sign} className="card p-3 flex items-start gap-3"><span className={cx('w-10 h-10 rounded-xl grid place-items-center quran text-xl shrink-0', s.color === 'rose' ? 'bg-[var(--color-rose-100)] text-[#8E4A41]' : s.color === 'gold' ? 'bg-[#F1EAD2] text-[#6E5E2E]' : 'bg-[var(--color-sage-100)] text-[#3E5A4B]')}>{s.sign}</span><span><span className="block text-xs font-semibold">{s.name}</span><span className="block text-[10.5px] text-[var(--color-ink-2)] mt-0.5 leading-snug">{s.meaning}</span></span></div>)}
        </div>

        <p className="text-xs font-semibold text-[var(--color-ink-3)] mt-6 mb-2">سيناريوهات تفاعلية — اختر الموضع الصحيح</p>
        <div className="card p-4 pattern">
          {surah && sc.ref.startsWith('1:') && <QuranText ayahs={surah.ayahs.filter((a) => a.n === Number(sc.ref.split(':')[1]))} scale={0.95} showNumbers={false} className="!text-center" />}
          {!sc.ref.startsWith('1:') && <p className="quran text-2xl text-center">{sc.ref === '112:1' ? 'قُلْ هُوَ ٱللَّهُ أَحَدٌ' : 'ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ'}</p>}
          <p className="text-sm font-medium mt-3 leading-relaxed">{sc.prompt}</p>
          <div className="mt-3 flex flex-col gap-2">
            {sc.options.map((o, k) => <button key={o} onClick={() => pick(k)} className={cx('text-right rounded-xl border px-3 py-2.5 text-sm transition', picked == null ? 'border-[var(--color-line)] hover:bg-[var(--color-surface-2)]' : k === sc.answer ? 'bg-[var(--color-sage-100)] border-[var(--color-sage)] dark:bg-[rgba(120,153,135,.2)]' : k === picked ? 'bg-[var(--color-rose-100)] border-[var(--color-rose)] dark:bg-[rgba(180,101,91,.2)]' : 'border-[var(--color-line)] opacity-50')}>{o}</button>)}
          </div>
          {picked != null && <div className="mt-3 rise"><p className="text-sm flex items-center gap-1.5 font-medium">{picked === sc.answer ? <><CheckCircle2 size={16} className="text-[var(--color-brand)]" /> أحسنت</> : <><XCircle size={16} className="text-[var(--color-rose)]" /> ليس هذا</>}</p><p className="text-xs text-[var(--color-ink-2)] mt-1 leading-relaxed">{sc.why}</p>
            <div className="mt-3 flex items-center justify-between"><Chip tone="brand">{ar(score)} / {ar(i + 1)}</Chip>{i < WAQF_SCENARIOS.length - 1 ? <button onClick={() => { setI(i + 1); setPicked(null) }} className="btn btn-primary !py-2 text-xs">السيناريو التالي</button> : <button onClick={() => nav('/lesson/wq-meaning')} className="btn btn-primary !py-2 text-xs">الدرس التفاعلي <ChevronLeft size={14} /></button>}</div></div>}
        </div>
        <p className="text-[11px] text-[var(--color-ink-3)] mt-4 mb-4 leading-relaxed">التقييمات التفسيرية والسياقية هنا تتبع توجيهاً علمياً معتمداً، وتُراجع من مختصين قبل الإنتاج.</p>
      </div>
    </Page>
  )
}
