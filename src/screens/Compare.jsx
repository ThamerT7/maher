import React, { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CheckCircle2, XCircle, Mic } from 'lucide-react'
import { Page } from '../components/Shell.jsx'
import { TopBar, Card, Chip, Demo } from '../components/ui.jsx'
import Mouth from '../components/Mouth.jsx'
import RecordPanel from '../components/RecordPanel.jsx'
import { PAIRS, letter as L, POINTS, SIFAT_NAMES } from '../data/letters.js'
import { Example } from './LetterLesson.jsx'
import { ar, cx } from '../lib/format.js'

export default function Compare() {
  const { id } = useParams()
  const nav = useNavigate()
  const p = PAIRS.find((x) => x.id === id)
  const [side, setSide] = useState(0)
  const [quiz, setQuiz] = useState({ i: 0, picked: null, score: 0 })
  if (!p) return <Page><TopBar title="مقارنة" /></Page>
  const letters = [p.a, p.b, p.c].filter(Boolean).map(L)
  const cur = letters[side]
  const flat = p.words.flat()
  const qWord = flat[quiz.i % flat.length]
  const qAnswer = letters.find((l) => Array.from(qWord).some((c) => (c === 'ٱ' ? 'ا' : c) === l.ch))?.ch
  const pick = (ch) => { if (quiz.picked) return; setQuiz({ ...quiz, picked: ch, score: quiz.score + (ch === qAnswer ? 1 : 0) }) }
  const next = () => setQuiz({ i: quiz.i + 1, picked: null, score: quiz.score })

  return (
    <Page>
      <TopBar title={p.title} sub="تمرين مقارنة الحروف المتشابهة" />
      <div className="px-5">
        <div className="card p-4 pattern">
          <div className="flex justify-center gap-3 mb-2">{letters.map((l, i) => <button key={l.ch} onClick={() => setSide(i)} className={cx('w-16 h-16 rounded-2xl quran text-4xl grid place-items-center transition', side === i ? 'bg-[var(--color-brand)] text-white shadow-lg' : 'bg-[var(--color-surface-2)]')}>{l.ch}</button>)}</div>
          <Mouth point={cur.point} compact />
          <p className="text-sm font-medium text-center">{POINTS[cur.point].name}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-1.5">{cur.sifat.slice(0, 5).map((s) => <Chip key={s}>{SIFAT_NAMES[s]}</Chip>)}</div>
        </div>
        <Card className="mt-3"><p className="text-xs font-semibold text-[var(--color-ink-3)]">الفرق الجوهري</p><p className="text-sm mt-1 leading-relaxed">{p.diff}</p></Card>

        <p className="text-xs font-semibold text-[var(--color-ink-3)] mt-5 mb-2">استمع إلى الفرق في كلمات قرآنية</p>
        <div className="flex flex-col gap-2">{p.words.map((row, i) => <div key={i} className="grid gap-2" style={{ gridTemplateColumns: `repeat(${row.length}, 1fr)` }}>{row.map((w) => <Example key={w} w={w} />)}</div>)}</div>

        <Card className="mt-5">
          <div className="flex items-center justify-between"><p className="text-sm font-semibold">ميّز بأذنك</p><Chip tone="brand">{ar(quiz.score)} / {ar(quiz.i + (quiz.picked ? 1 : 0))}</Chip></div>
          <p className="text-xs text-[var(--color-ink-3)] mt-1">استمع إلى الكلمة واختر الحرف الذي سمعته.</p>
          <div className="mt-3 flex justify-center"><Example w={qWord} big /></div>
          <div className="mt-3 flex justify-center gap-2">{letters.map((l) => <button key={l.ch} onClick={() => pick(l.ch)} className={cx('w-16 h-14 rounded-xl quran text-3xl grid place-items-center border transition', quiz.picked ? (l.ch === qAnswer ? 'bg-[var(--color-sage-100)] border-[var(--color-sage)]' : l.ch === quiz.picked ? 'bg-[var(--color-rose-100)] border-[var(--color-rose)]' : 'border-[var(--color-line)] opacity-50') : 'border-[var(--color-line)] hover:bg-[var(--color-surface-2)]')}>{l.ch}</button>)}</div>
          {quiz.picked && <div className="mt-3 flex items-center justify-between text-sm"><span className="flex items-center gap-1.5">{quiz.picked === qAnswer ? <><CheckCircle2 size={16} className="text-[var(--color-brand)]" /> أحسنت</> : <><XCircle size={16} className="text-[var(--color-rose)]" /> الحرف هو {qAnswer}</>}</span><button onClick={next} className="btn btn-ghost !py-1.5 text-xs">التالي</button></div>}
        </Card>

        <Card className="mt-3 text-center">
          <p className="text-sm font-semibold">سجّل الكلمتين متتاليتين</p>
          <p className="quran text-2xl mt-1">{p.words[0][0]} · {p.words[0][1]}</p>
          <div className="mt-3"><RecordPanel compact hint="سجّل ثم استمع إلى الفرق بنفسك" /></div>
          <p className="text-[11px] text-[var(--color-ink-3)] mt-2">المقارنة الصوتية الآلية <Demo>محاكاة</Demo> — استمع إلى تسجيلك ثم إلى المثال الموثّق.</p>
        </Card>
        <button onClick={() => nav(`/academy/makharij/${p.a}`)} className="btn btn-ghost w-full mt-3 mb-4 text-sm">العودة إلى حرف {L(p.a).name}</button>
      </div>
    </Page>
  )
}
