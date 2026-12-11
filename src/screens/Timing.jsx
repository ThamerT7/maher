import React, { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Play, Square, ChevronLeft } from 'lucide-react'
import { Page } from '../components/Shell.jsx'
import { TopBar, Card, Chip, Demo } from '../components/ui.jsx'
import RecordPanel from '../components/RecordPanel.jsx'
import { MARATIB } from '../data/tajweed.js'
import { Example } from './LetterLesson.jsx'
import { ar, cx } from '../lib/format.js'

const ITEMS = [
  { id: 'tabii', name: 'المد الطبيعي', beats: 2, w: 'مَٰلِكِ', kind: 'madd' },
  { id: 'muttasil', name: 'المد المتصل', beats: 4, w: 'جَآءَ', kind: 'madd' },
  { id: 'lazim', name: 'المد اللازم', beats: 6, w: 'ٱلضَّآلِّينَ', kind: 'madd' },
  { id: 'ghunna', name: 'الغنة (المشدد)', beats: 2, w: 'إِنَّ', kind: 'ghunna' },
  { id: 'ikhfa', name: 'غنة الإخفاء', beats: 2, w: 'شَرِّ', kind: 'ghunna' },
]

export default function Timing() {
  const nav = useNavigate()
  const [rate, setRate] = useState('tadwir')
  const [sel, setSel] = useState(ITEMS[2])
  const [run, setRun] = useState(false)
  const [t, setT] = useState(0)
  const raf = useRef(null), start = useRef(0)
  const speed = MARATIB.find((m) => m.id === rate).speed
  const beatMs = 420 / speed // زمن الحركة الواحدة — يتغير مع مرتبة القراءة
  const total = sel.beats * beatMs
  useEffect(() => { if (!run) { cancelAnimationFrame(raf.current); return } start.current = performance.now(); const tick = (now) => { const e = now - start.current; setT(Math.min(1, e / total)); if (e < total) raf.current = requestAnimationFrame(tick); else setRun(false) }; raf.current = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf.current) }, [run, total])
  return (
    <Page>
      <TopBar title="مدرّب الأزمنة" sub="المد والغنة بوتيرة قراءتك" right={<Demo>تصور تمثيلي</Demo>} />
      <div className="px-5">
        <Card><p className="text-xs font-semibold text-[var(--color-ink-3)]">مرتبة القراءة</p>
          <div className="mt-2 grid grid-cols-3 gap-2">{MARATIB.map((m) => <button key={m.id} onClick={() => setRate(m.id)} className={cx('rounded-xl py-2.5 text-xs font-medium border transition', rate === m.id ? 'bg-[var(--color-brand)] text-white border-transparent' : 'border-[var(--color-line)]')}>{m.name}</button>)}</div>
          <p className="text-[11px] text-[var(--color-ink-3)] mt-2 leading-relaxed">{MARATIB.find((m) => m.id === rate).desc} — الحركة هنا ≈ {ar(Math.round(beatMs))} مللي ثانية، وهي قيمة تمثيلية لا معيارية.</p>
        </Card>

        <div className="card p-5 mt-3 pattern">
          <div className="flex items-center justify-between"><p className="font-semibold">{sel.name}</p><Chip tone="gold">{ar(sel.beats)} حركات</Chip></div>
          <p className="quran text-5xl text-center my-4 leading-[1.5]">{sel.w}</p>
          <div className="relative h-10">
            <div className="absolute inset-y-3 inset-x-0 rounded-full bg-[var(--color-line)]" />
            <div className="absolute inset-y-3 right-0 rounded-full" style={{ width: `${t * 100}%`, background: sel.kind === 'madd' ? 'linear-gradient(90deg,#C5B486,#A8955F)' : 'linear-gradient(90deg,#789987,#3F7A64)', transition: run ? 'none' : 'width .3s' }} />
            {Array.from({ length: sel.beats + 1 }).map((_, i) => <span key={i} className="absolute top-0 w-px h-10 bg-[var(--color-ink-3)]/50" style={{ right: `${(i / sel.beats) * 100}%` }} />)}
            {Array.from({ length: sel.beats }).map((_, i) => <span key={i} className="absolute -bottom-4 text-[10px] text-[var(--color-ink-3)] tabular" style={{ right: `calc(${((i + 0.5) / sel.beats) * 100}% - 4px)` }}>{ar(i + 1)}</span>)}
          </div>
          <div className="mt-7 flex items-center justify-center gap-3">
            <button onClick={() => { setT(0); setRun(!run) }} className="btn btn-primary !py-2.5 text-sm">{run ? <Square size={15} /> : <Play size={15} />} {run ? 'إيقاف' : 'شغّل العدّاد'}</button>
            <Example w={sel.w} />
          </div>
          <p className="text-[11px] text-[var(--color-ink-3)] mt-3 text-center">{sel.kind === 'madd' ? 'امدد الصوت حتى نهاية الشريط دون انقطاع.' : 'أخرج الغنة من الخيشوم طوال الشريط.'}</p>
        </div>

        <div className="mt-3 grid grid-cols-5 gap-1.5">{ITEMS.map((it) => <button key={it.id} onClick={() => { setSel(it); setT(0); setRun(false) }} className={cx('card py-2 text-center', sel.id === it.id && 'ring-2 ring-[var(--color-brand)] border-transparent')}><span className="block text-lg font-semibold tabular">{ar(it.beats)}</span><span className="block text-[9px] text-[var(--color-ink-3)] leading-tight">{it.name.replace('المد ', '')}</span></button>)}</div>

        <Card className="mt-4 text-center">
          <p className="text-sm font-semibold">سجّل مع العدّاد</p><p className="text-xs text-[var(--color-ink-3)] mt-0.5">شغّل العدّاد ثم سجّل الكلمة محاولاً مطابقة الزمن</p>
          <div className="mt-3"><RecordPanel compact hint="سجّل ثم استمع وقارن مع شريط الزمن" /></div>
        </Card>
        <Card className="mt-3"><p className="text-xs font-semibold text-[var(--color-ink-3)]">قاعدة ذهبية</p><p className="text-sm mt-1 leading-relaxed">الأزمنة نسبية: الحركة زمن النطق بحرف متحرك في سرعتك. ما يهم هو <b>الاتساق</b>: أن يكون متصلك مثل منفصلك، وعارضك واحداً في رؤوس الآي كلها.</p></Card>
        <button onClick={() => nav('/lesson/tj-madd')} className="btn btn-ghost w-full mt-3 mb-4 text-sm">الدرس التفاعلي: المدود والأزمنة <ChevronLeft size={15} /></button>
      </div>
    </Page>
  )
}
