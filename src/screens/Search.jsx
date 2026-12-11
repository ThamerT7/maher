import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Mic, Square, Search as SearchIcon, ChevronLeft } from 'lucide-react'
import { Page } from '../components/Shell.jsx'
import { TopBar, Chip, Card } from '../components/ui.jsx'
import SpeechConsent from '../components/SpeechConsent.jsx'
import { useSurahList } from '../hooks/useSurah.js'
import { useSpeech } from '../hooks/useSpeech.js'
import { asrNorm, sim } from '../lib/align.js'
import { useStore } from '../store/useStore.js'
import { ar, cx } from '../lib/format.js'

let indexPromise = null
const loadIndex = () => (indexPromise ||= fetch(`${import.meta.env.BASE_URL}data/index.json`).then((r) => r.json()).then((rows) => {
  const ayahs = rows.map(([s, a, t]) => ({ s, a, words: t.split(' ') }))
  const vocab = new Map() // word → [[ayahIdx, pos]]
  ayahs.forEach((x, idx) => x.words.forEach((w, p) => { let l = vocab.get(w); if (!l) vocab.set(w, (l = [])); l.push([idx, p]) }))
  return { ayahs, vocab, words: [...vocab.keys()] }
}))

/** بحث تقريبي عن عبارة: نطابق كل كلمة في الاستعلام بأقرب كلمات المعجم ثم نبحث عن تتابعها في الآيات */
function search(ix, query, limit = 12) {
  const q = query.split(/\s+/).map(asrNorm).filter(Boolean)
  if (!q.length) return []
  const matchSets = q.map((t) => { const set = new Map(); for (const w of ix.words) { const s = w === t ? 1 : (Math.abs(w.length - t.length) <= 2 ? sim(w, t) : 0); if (s >= (t.length <= 3 ? 1 : 0.75)) set.set(w, s) } return set })
  const cand = new Map() // ayahIdx → best {score, start, len, matched}
  // نرسو على أي كلمة من الاستعلام (العبارة قد تمتد عبر آيتين) ونمدّ المطابقة إلى الأمام
  for (let k0 = 0; k0 < q.length; k0++) for (const [w, s0] of matchSets[k0]) for (const [idx, p] of ix.vocab.get(w)) {
    const x = ix.ayahs[idx]
    let score = s0, k = k0 + 1, pos = p + 1, matched = 1
    while (k < q.length && pos < x.words.length) {
      const s1 = matchSets[k].get(x.words[pos])
      if (s1) { score += s1; matched++; k++; pos++ }
      else if (pos + 1 < x.words.length && matchSets[k].get(x.words[pos + 1])) { pos++ } // كلمة ساقطة في النطق
      else { k++ } // كلمة زائدة في النطق
    }
    const prev = cand.get(idx)
    if (!prev || matched > prev.matched || (matched === prev.matched && score > prev.score)) cand.set(idx, { score, start: p, matched, len: pos - p })
  }
  return [...cand.entries()].map(([idx, m]) => ({ ...ix.ayahs[idx], ...m })).filter((m) => m.matched >= Math.min(2, q.length, m.words.length)).sort((a, b) => b.matched - a.matched || b.score - a.score || a.words.length - b.words.length).slice(0, limit)
}

export default function Search() {
  const nav = useNavigate()
  const list = useSurahList()
  const consent = useStore((s) => s.profile.consent.speech)
  const [ix, setIx] = useState(null)
  const [text, setText] = useState('')
  const [results, setResults] = useState([])
  const speech = useSpeech()
  useEffect(() => { loadIndex().then(setIx) }, [])
  useEffect(() => { if (speech.heard) setText(speech.heard) }, [speech.heard])
  useEffect(() => { if (!ix) return; const t = setTimeout(() => setResults(text.trim() ? search(ix, text) : []), 120); return () => clearTimeout(t) }, [text, ix])
  useEffect(() => () => speech.stop(), [])
  const name = (n) => list.find((s) => s.n === n)?.name || `سورة ${ar(n)}`

  return (
    <Page>
      <TopBar title="ابحث بصوتك" sub="اقرأ أي جزء من آية ويجدها ماهر" />
      <div className="px-5">
        <div className="card p-2 flex items-center gap-2">
          <SearchIcon size={16} className="text-[var(--color-ink-3)] shrink-0" />
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="اكتب كلمات من الآية… أو اضغط الميكروفون" className="flex-1 bg-transparent outline-none text-sm py-2" dir="rtl" />
          {speech.supported && consent !== false && (speech.state === 'listening'
            ? <button onClick={() => speech.stop()} className="w-10 h-10 rounded-full bg-[var(--color-rose)] text-white grid place-items-center" aria-label="إيقاف"><Square size={16} /></button>
            : <button onClick={() => { setText(''); speech.start() }} className="w-10 h-10 rounded-full bg-[var(--color-brand)] text-white grid place-items-center" aria-label="ابحث بصوتك"><Mic size={16} /></button>)}
        </div>
        {consent === undefined && speech.supported && <div className="mt-3"><SpeechConsent /></div>}
        {speech.state === 'listening' && <p className="text-[11px] text-[var(--color-ink-3)] mt-2 flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-[var(--color-rose)] animate-pulse" /> يستمع… اقرأ العبارة ثم اضغط إيقاف</p>}
        {!ix && <p className="text-xs text-[var(--color-ink-3)] mt-3">يحمّل فهرس المصحف…</p>}
        <div className="mt-4 flex flex-col gap-2">
          {results.map((r) => (
            <Card key={`${r.s}:${r.a}`} onClick={() => nav(`/quran/${r.s}?ayah=${r.a}`)} className="flex items-center gap-3">
              <span className="flex-1 min-w-0"><span className="block text-[11px] text-[var(--color-ink-3)]">{name(r.s)} · آية {ar(r.a)}</span><span className="block quran text-lg leading-[1.9] mt-0.5"><Snippet r={r} /></span></span>
              <ChevronLeft size={16} className="text-[var(--color-ink-3)] shrink-0" />
            </Card>
          ))}
          {ix && text.trim() && results.length === 0 && <p className="text-xs text-[var(--color-ink-3)] text-center py-6">لم نجد آية تطابق هذه الكلمات. جرّب كلمتين متتاليتين أو أكثر.</p>}
        </div>
        <p className="text-[11px] text-[var(--color-ink-3)] mt-6 leading-relaxed">البحث يطابق كلماتك مع نص المصحف المعتمد مطابقة تقريبية (يتسامح مع اختلاف الرسم والهمزات). لا يُولَّد أي نص قرآني.</p>
      </div>
    </Page>
  )
}

/** مقتطف الآية من الفهرس المعياري مع إبراز الكلمات المطابقة */
function Snippet({ r }) {
  const from = Math.max(0, r.start - 2), to = Math.min(r.words.length, r.start + r.len + 3)
  return <>{from > 0 && '… '}{r.words.slice(from, to).map((w, k) => <span key={k} className={cx(from + k >= r.start && from + k < r.start + r.len && 'text-[var(--color-brand)] dark:text-[#9CCDB9] font-semibold')}>{w} </span>)}{to < r.words.length && '…'}</>
}
