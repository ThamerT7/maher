import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Eye, ChevronsLeft, SkipForward, Mic, Square, Repeat, ListChecks, EyeOff } from 'lucide-react'
import { Page } from '../components/Shell.jsx'
import { TopBar, Chip, Card } from '../components/ui.jsx'
import QuranText from '../components/QuranText.jsx'
import SpeechConsent from '../components/SpeechConsent.jsx'
import { useSurahList } from '../hooks/useSurah.js'
import { useSpeech } from '../hooks/useSpeech.js'
import { align, expectedWords, settle, tokenize } from '../lib/align.js'
import { loadSurah, splitWords } from '../lib/quran.js'
import { useStore } from '../store/useStore.js'
import { ar, cx } from '../lib/format.js'

/**
 * اختبار الحفظ — كما يختبر الشيخ طالبه: نعطيك أول كلمات مقطع من أي موضع في نطاقك، وتكمل من حفظك.
 * المطابقة حقيقية عبر محرك التعرّف في المتصفح؛ الكشف يُحتسب خطأً كما في الاختبار الحقيقي.
 */
const RANGES = [
  { id: 'surah', name: 'هذه السورة' },
  { id: 'last', name: 'أواخر جزء عمّ (الزلزلة → الناس)', surahs: Array.from({ length: 16 }, (_, k) => 99 + k) },
  { id: 'amma', name: 'جزء عمّ كاملاً', surahs: Array.from({ length: 37 }, (_, k) => 78 + k) },
  { id: 'tabarak', name: 'جزء تبارك', surahs: Array.from({ length: 11 }, (_, k) => 67 + k) },
]
const HINT = 3

function buildQuestion(surahs, lenWords) {
  const pool = surahs.filter((s) => s.ayahs.length)
  const s = pool[Math.floor(Math.random() * pool.length)]
  const allWords = []
  s.ayahs.forEach((a) => splitWords(a.t).forEach((w, i) => allWords.push({ a: a.n, i, w })))
  const usable = allWords.filter((x) => /[ء-ي]/.test(x.w))
  if (usable.length < HINT + 4) return null
  const maxStart = Math.max(0, allWords.length - (HINT + 4))
  let start = Math.floor(Math.random() * Math.min(maxStart + 1, allWords.length))
  while (start > 0 && !/[ء-ي]/.test(allWords[start].w)) start--
  // يمتد السؤال إلى نهاية الآية التي يبلغها الطول المطلوب
  let end = Math.min(allWords.length - 1, start + lenWords - 1)
  while (end + 1 < allWords.length && allWords[end + 1].a === allWords[end].a) end++
  const slice = allWords.slice(start, end + 1)
  // آيات اصطناعية للعرض (الأولى مقصوصة من بدايتها)
  const byAyah = new Map()
  for (const x of slice) { if (!byAyah.has(x.a)) byAyah.set(x.a, []); byAyah.get(x.a).push(x) }
  const ayahs = [...byAyah.entries()].map(([a, ws]) => ({ n: a, t: ws.map((x) => x.w).join(' '), offset: ws[0].i }))
  return { surah: s.n, name: s.name, ayahs, offsetOf: Object.fromEntries(ayahs.map((a) => [a.n, a.offset])), words: slice.length, from: `${slice[0].a}:${slice[0].i}` }
}

export default function Test() {
  const nav = useNavigate()
  const [sp] = useSearchParams()
  const list = useSurahList()
  const { profile, recordSession } = useStore()
  const consent = profile.consent.speech
  const [range, setRange] = useState(sp.get('surah') ? 'surah' : 'last')
  const [count, setCount] = useState(5)
  const [len, setLen] = useState(2)
  const [surahs, setSurahs] = useState(null)
  const [phase, setPhase] = useState('setup') // setup | run | done
  const [qs, setQs] = useState([])
  const [qi, setQi] = useState(0)
  const [peeked, setPeeked] = useState(() => new Set())
  const [results, setResults] = useState([])
  const [tokenOffset, setTokenOffset] = useState(0)
  const [settled, setSettled] = useState(null) // 'ok' | 'bad' أثناء انتقال السؤال
  const speech = useSpeech()
  const surahN = Number(sp.get('surah') || 112)

  const rangeSurahs = range === 'surah' ? [surahN] : RANGES.find((r) => r.id === range).surahs
  const q = qs[qi]
  const expected = useMemo(() => (q ? expectedWords(q.ayahs) : []), [q])
  const tokens = useMemo(() => tokenize(speech.heard).slice(tokenOffset), [speech.heard, tokenOffset])
  const raw = useMemo(() => align(expected, tokens), [expected, tokens])
  const live = useMemo(() => settle(raw), [raw])
  const hintKeys = useMemo(() => new Set(expected.slice(0, HINT).map((e) => e.key)), [expected])
  const flags = useMemo(() => { const m = new Map(); live.status.forEach((s, k) => { if (s === 'ok') m.set(expected[k].key, 'ok'); else if (s === 'near') m.set(expected[k].key, 'soft'); else if (s === 'miss') m.set(expected[k].key, 'hard') }); return m }, [live, expected])
  const active = expected[Math.min(live.pos, expected.length - 1)]?.key
  const done = expected.length > 0 && raw.pos >= expected.length

  const start = async () => {
    speech.start() // داخل النقرة قبل أي انتظار (شرط iOS)
    const loaded = await Promise.all(rangeSurahs.map((n) => loadSurah(n)))
    setSurahs(loaded)
    const built = []
    for (let k = 0; k < count * 3 && built.length < count; k++) { const b = buildQuestion(loaded, len * 9); if (b) built.push(b) }
    setQs(built); setQi(0); setResults([]); setPeeked(new Set()); setTokenOffset(0); setSettled(null)
    setPhase('run')
  }
  const realKey = (key) => { const [a, i] = key.split(':').map(Number); return `${q.surah}:${a}:${i + (q.offsetOf[a] || 0)}` }
  const finishQuestion = (skipped = false) => {
    if (!q) return
    const okKeys = [], missedKeys = []
    raw.status.forEach((s, k) => { const e = expected[k]; if (hintKeys.has(e.key)) return; if (peeked.has(e.key)) return; if (s === 'ok' || s === 'near') okKeys.push(realKey(e.key)); else missedKeys.push(realKey(e.key)) })
    const peekedKeys = [...peeked].map(realKey)
    const ok = !skipped && missedKeys.length === 0 && peekedKeys.length === 0
    setResults((r) => [...r, { q, ok, skipped, missed: missedKeys.length + (skipped ? expected.length - HINT - okKeys.length : 0), peeked: peekedKeys.length, okKeys, missedKeys: skipped ? [...missedKeys, ...expected.slice(HINT).map((e) => realKey(e.key)).filter((k) => !okKeys.includes(k))] : missedKeys, peekedKeys }])
    setSettled(ok ? 'ok' : 'bad')
    setTimeout(() => {
      setSettled(null); setPeeked(new Set()); setTokenOffset(tokenize(speech.heard).length)
      if (qi + 1 >= qs.length) { speech.stop(); setPhase('done') } else setQi(qi + 1)
    }, 1100)
  }
  useEffect(() => { if (done && !settled && phase === 'run') finishQuestion(false) }, [done])
  useEffect(() => () => speech.stop(), [])
  useEffect(() => {
    if (phase !== 'done' || !results.length) return
    const id = `test-${Date.now()}`
    const okKeys = results.flatMap((r) => r.okKeys), missedKeys = results.flatMap((r) => r.missedKeys), peekedKeys = results.flatMap((r) => r.peekedKeys)
    recordSession({ id, mode: 'test', surah: rangeSurahs[0], range, questions: results.length, correct: results.filter((r) => r.ok).length, words: okKeys.length + missedKeys.length + peekedKeys.length, ok: okKeys.length, missed: missedKeys.length, peeked: peekedKeys.length, extra: 0, durationMs: speech.elapsed(), okKeys, missedKeys, peekedKeys })
  }, [phase])

  const peekWord = () => { if (active) setPeeked((s) => new Set(s).add(active)) }
  const peekAyah = () => { if (!active) return; const [a] = active.split(':').map(Number); setPeeked((s) => { const m = new Set(s); expected.forEach((e, k) => { if (e.ayah === a && k >= live.pos) m.add(e.key) }); return m }) }
  const hidden = (key, flag) => !hintKeys.has(key) && !flag && !peeked.has(key) && !settled

  if (phase === 'setup') return (
    <Page>
      <TopBar title="اختبار الحفظ" sub="كما يختبرك الشيخ: من أي موضع" to="/quran" />
      <div className="px-5 stagger">
        <Card className="text-sm leading-relaxed text-[var(--color-ink-2)]">نعطيك أول ثلاث كلمات من مقطع عشوائي في نطاقك، وتكمل من حفظك حتى نهاية المقطع. الكشف عن كلمة يُحتسب خطأً، كما في الاختبار الحقيقي.</Card>
        <p className="text-xs font-semibold text-[var(--color-ink-3)] mt-5 mb-2">النطاق</p>
        <div className="flex flex-col gap-2">{RANGES.map((r) => <button key={r.id} onClick={() => setRange(r.id)} className={cx('card p-3.5 text-right text-sm', range === r.id && 'ring-2 ring-[var(--color-brand)] border-transparent')}>{r.id === 'surah' ? `${r.name}: ${list.find((s) => s.n === surahN)?.name || ''}` : r.name}</button>)}</div>
        <div className="grid grid-cols-2 gap-3 mt-5">
          <div><p className="text-xs font-semibold text-[var(--color-ink-3)] mb-2">عدد الأسئلة</p><div className="flex gap-1 bg-[var(--color-surface-2)] p-1 rounded-full">{[5, 10, 15].map((c) => <button key={c} onClick={() => setCount(c)} className={cx('flex-1 py-1.5 rounded-full text-xs font-medium tabular', count === c ? 'bg-[var(--color-surface)] shadow-sm' : 'text-[var(--color-ink-3)]')}>{ar(c)}</button>)}</div></div>
          <div><p className="text-xs font-semibold text-[var(--color-ink-3)] mb-2">طول السؤال (أسطر)</p><div className="flex gap-1 bg-[var(--color-surface-2)] p-1 rounded-full">{[2, 3, 5].map((c) => <button key={c} onClick={() => setLen(c)} className={cx('flex-1 py-1.5 rounded-full text-xs font-medium tabular', len === c ? 'bg-[var(--color-surface)] shadow-sm' : 'text-[var(--color-ink-3)]')}>{ar(c)}</button>)}</div></div>
        </div>
        {consent === undefined && speech.supported ? <div className="mt-5"><SpeechConsent /></div> : (
          <button onClick={start} disabled={!speech.supported || consent === false} className="btn btn-primary w-full mt-6"><Mic size={16} /> ابدأ الاختبار</button>
        )}
        {!speech.supported && <p className="text-[11px] text-[var(--color-rose)] mt-2 text-center">المتصفح لا يوفّر التعرّف الصوتي؛ لا يمكن إجراء الاختبار هنا.</p>}
        {consent === false && <p className="text-[11px] text-[var(--color-ink-3)] mt-2 text-center">التتبع الصوتي متوقف من الإعدادات.</p>}
      </div>
    </Page>
  )

  if (phase === 'done') {
    const correct = results.filter((r) => r.ok).length
    return (
      <Page>
        <TopBar title="نتيجة الاختبار" to="/quran" />
        <div className="px-5">
          <div className={cx('card-brand p-5 grain', correct === results.length && '!bg-[var(--color-sage)]')}>
            <p className="text-xs opacity-75">{RANGES.find((r) => r.id === range)?.name}</p>
            <p className="text-2xl font-semibold mt-1">{ar(correct)} من {ar(results.length)} أسئلة صحيحة</p>
            <p className="text-sm opacity-85 mt-1">{correct === results.length ? 'حفظ متين من أي موضع. ثبّته بجلسة أخرى بعد أيام.' : 'المواضع التي تعثرت فيها الآن ملوّنة على المصحف حتى تراجعها.'}</p>
          </div>
          <div className="mt-4 flex flex-col gap-2">
            {results.map((r, k) => (
              <Card key={k} onClick={() => nav(`/quran/${r.q.surah}?ayah=${r.q.ayahs[0].n}&mode=hidden`)} className={cx('flex items-center gap-3', r.ok ? 'border-[var(--color-sage)]/60' : 'border-[var(--color-rose)]/40')}>
                <span className={cx('w-8 h-8 rounded-full grid place-items-center text-xs font-semibold', r.ok ? 'bg-[var(--color-sage-100)] text-[var(--color-brand)]' : 'bg-[var(--color-rose-100)] text-[#8E4A41]')}>{ar(k + 1)}</span>
                <span className="flex-1 min-w-0"><span className="block quran text-lg truncate">{r.q.ayahs[0].t.split(' ').slice(0, 5).join(' ')}…</span><span className="block text-[11px] text-[var(--color-ink-3)]">{r.q.name} · آية {ar(r.q.ayahs[0].n)}{r.skipped ? ' · تخطّيت' : r.ok ? ' · صحيح' : ` · ${ar(r.missed)} لم تصل${r.peeked ? ` · ${ar(r.peeked)} مكشوفة` : ''}`}</span></span>
              </Card>
            ))}
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2"><button className="btn btn-primary text-sm" onClick={() => setPhase('setup')}><Repeat size={15} /> اختبار آخر</button><button className="btn btn-ghost text-sm" onClick={() => nav('/mastery')}>سجلي</button></div>
        </div>
      </Page>
    )
  }

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <TopBar title={`سؤال ${ar(qi + 1)} من ${ar(qs.length)}`} sub={speech.state === 'listening' ? 'أكمل من حفظك…' : 'توقف الاستماع'} to="/quran" right={<Chip tone="brand" className="!text-[10px]"><EyeOff size={11} /> اختبار</Chip>} />
      <div className="flex-1 mx-4 mt-2 relative min-h-0">
        <div className={cx('absolute inset-0 card pattern overflow-clip transition-colors duration-500', settled === 'ok' && '!bg-[color-mix(in_oklab,var(--color-sage)_35%,var(--color-surface))]', settled === 'bad' && '!bg-[color-mix(in_oklab,var(--color-rose)_25%,var(--color-surface))]')}>
          <div className="absolute inset-x-0 top-0 h-1 bg-[var(--color-line)]"><div className="h-full bg-[var(--color-gold)] transition-all" style={{ width: `${(raw.pos / Math.max(1, expected.length)) * 100}%` }} /></div>
          <div className="absolute inset-0 p-5 pt-6 overflow-y-auto no-scrollbar">
            <p className="text-[11px] text-[var(--color-ink-3)] mb-3">{q?.name} · آية {ar(q?.ayahs[0].n)}{q?.ayahs.length > 1 ? `–${ar(q.ayahs[q.ayahs.length - 1].n)}` : ''}</p>
            {q && <QuranText ayahs={q.ayahs} scale={1.05} flags={flags} hidden={hidden} active={speech.state === 'listening' ? active : null} showNumbers />}
          </div>
          <div className="absolute inset-x-3 bottom-3 rounded-2xl bg-[var(--color-surface)]/95 backdrop-blur border border-[var(--color-line)] px-2 py-1.5 flex items-center gap-2">
            <button onClick={peekWord} className="chip !text-[10px]"><Eye size={12} /> كلمة</button>
            <button onClick={peekAyah} className="chip !text-[10px]"><ChevronsLeft size={12} /> الآية</button>
            <span className="flex-1 min-w-0 heard-strip text-[10.5px] text-[var(--color-ink-3)]">{tokens.length ? tokens.slice(-6).join(' ') : speech.state === 'listening' ? 'يستمع…' : ''}</span>
            {speech.state !== 'listening' && <button onClick={() => speech.start()} className="chip chip-brand !text-[10px]"><Mic size={12} /> تشغيل</button>}
            <button onClick={() => finishQuestion(true)} className="chip !text-[10px]"><SkipForward size={12} /> التالي</button>
          </div>
        </div>
      </div>
      <div className="shrink-0 px-5 py-3 flex items-center justify-between text-[11px] text-[var(--color-ink-3)]"><span>الكشف يُحتسب خطأً</span><button onClick={() => { speech.stop(); setPhase('done') }} className="flex items-center gap-1"><Square size={11} /> إنهاء الاختبار</button></div>
    </div>
  )
}
