import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Headphones, Square, Volume2, BookOpen, ScrollText } from 'lucide-react'
import { Sheet } from './ui.jsx'
import { ayahAudioUrl, play, stop } from '../lib/quran.js'
import { STORIES } from '../data/stories.js'
import { ar, cx } from '../lib/format.js'

const SOURCES = [
  { id: 'muyassar', name: 'الميسر', full: 'التفسير الميسر — مجمع الملك فهد لطباعة المصحف الشريف', short: true },
  { id: 'saadi', name: 'السعدي', full: 'تيسير الكريم الرحمن — عبد الرحمن بن ناصر السعدي' },
]
const cache = new Map()
const loadTafsir = (src, s) => {
  const k = `${src}/${s}`
  if (!cache.has(k)) cache.set(k, fetch(`${import.meta.env.BASE_URL}data/tafsir/${src}/${s}.json`).then((r) => r.json()).catch(() => ({})))
  return cache.get(k)
}

/** قراءة آلية بصوت الجهاز (Web Speech) — ليست تسجيلاً بشرياً، وتُسمّى كذلك في الواجهة */
function useReadAloud() {
  const [speaking, setSpeaking] = useState(false)
  const stopRead = () => { try { window.speechSynthesis?.cancel() } catch {} setSpeaking(false) }
  const read = (text) => {
    if (!('speechSynthesis' in window)) return false
    stopRead()
    const u = new SpeechSynthesisUtterance(text.replace(/[{}\[\]]/g, ''))
    const v = window.speechSynthesis.getVoices().find((x) => /^ar/i.test(x.lang) && /sa|SA/.test(x.lang)) || window.speechSynthesis.getVoices().find((x) => /^ar/i.test(x.lang))
    if (v) u.voice = v
    u.lang = 'ar-SA'; u.rate = 0.95
    u.onend = () => setSpeaking(false); u.onerror = () => setSpeaking(false)
    setSpeaking(true)
    window.speechSynthesis.speak(u)
    return true
  }
  useEffect(() => () => stopRead(), [])
  return { speaking, read, stopRead, supported: typeof window !== 'undefined' && 'speechSynthesis' in window }
}

/**
 * ورقة التدبّر: نص الآية، تفسيرها من مصدرين معتمدين، استماع للآية وقراءة آلية للتفسير، وفهرس قصص القرآن.
 */
export default function TadabburSheet({ open, onClose, surah, surahName, ayahN, onAyah, reciter }) {
  const nav = useNavigate()
  const [src, setSrc] = useState('muyassar')
  const [texts, setTexts] = useState({})
  const [tab, setTab] = useState('tafsir') // tafsir | stories
  const [playing, setPlaying] = useState(false)
  const { speaking, read, stopRead, supported } = useReadAloud()
  const ayah = surah?.ayahs.find((a) => a.n === ayahN)
  const count = surah?.ayahs.length || 0

  useEffect(() => { if (!open || !surah) return; let ok = true; loadTafsir(src, surah.n).then((d) => ok && setTexts((t) => ({ ...t, [src]: d }))); return () => { ok = false } }, [open, surah?.n, src])
  useEffect(() => { if (!open) { stop(); setPlaying(false); stopRead() } }, [open])
  useEffect(() => { stopRead(); stop(); setPlaying(false) }, [ayahN])
  const text = texts[src]?.[ayahN] || ''
  const story = useMemo(() => ayah && STORIES.find((st) => st.s === surah.n && ayahN >= st.from && ayahN <= st.to), [surah?.n, ayahN])

  const playAyah = () => { if (!ayah) return; if (playing) { stop(); setPlaying(false); return } stopRead(); setPlaying(true); play(ayahAudioUrl(reciter, ayah.g), { onEnd: () => setPlaying(false) }) }
  const goStory = (st) => { setTab('tafsir'); nav(`/quran/${st.s}?ayah=${st.from}&tadabbur=${st.from}`) }

  return (
    <Sheet open={open} onClose={onClose} tall title="تدبّر">
      <div className="flex gap-1 bg-[var(--color-surface-2)] p-1 rounded-full mb-3">
        {[['tafsir', 'التفسير', BookOpen], ['stories', 'قصص القرآن', ScrollText]].map(([id, label, Icon]) => <button key={id} onClick={() => setTab(id)} className={cx('flex-1 py-1.5 rounded-full text-xs font-medium flex items-center justify-center gap-1.5', tab === id ? 'bg-[var(--color-surface)] shadow-sm' : 'text-[var(--color-ink-3)]')}><Icon size={13} /> {label}</button>)}
      </div>

      {tab === 'tafsir' && ayah && (
        <div>
          <div className="flex items-center gap-2">
            <button onClick={() => onAyah(Math.max(1, ayahN - 1))} disabled={ayahN <= 1} className="w-9 h-9 rounded-full card grid place-items-center disabled:opacity-30" aria-label="الآية السابقة"><ChevronRight size={18} /></button>
            <p className="flex-1 text-center text-xs text-[var(--color-ink-3)]">{surahName} · آية {ar(ayahN)} من {ar(count)}{story ? ` · ${story.title}` : ''}</p>
            <button onClick={() => onAyah(Math.min(count, ayahN + 1))} disabled={ayahN >= count} className="w-9 h-9 rounded-full card grid place-items-center disabled:opacity-30" aria-label="الآية التالية"><ChevronLeft size={18} /></button>
          </div>
          <p className="quran text-center text-[1.55rem] leading-[2] mt-3 px-1">{ayah.t} <span className="ayah-end">{ar(ayah.n)}</span></p>
          <div className="flex items-center justify-center gap-2 mt-2">
            <button onClick={playAyah} className={cx('chip', playing && 'chip-rose')}>{playing ? <Square size={12} /> : <Headphones size={13} />} {playing ? 'إيقاف' : 'استمع للآية'}</button>
            {supported && <button onClick={() => (speaking ? stopRead() : text && read(text))} disabled={!text} className={cx('chip', speaking && 'chip-rose')} title="قراءة آلية بصوت الجهاز">{speaking ? <Square size={12} /> : <Volume2 size={13} />} {speaking ? 'إيقاف القراءة' : 'اسمع التفسير'}</button>}
          </div>

          <div className="mt-4 flex items-center gap-2">
            <p className="text-xs font-semibold flex-1">التفسير</p>
            <div className="flex gap-1 bg-[var(--color-surface-2)] p-0.5 rounded-full">{SOURCES.map((x) => <button key={x.id} onClick={() => setSrc(x.id)} className={cx('px-3 py-1 rounded-full text-[11px] font-medium', src === x.id ? 'bg-[var(--color-surface)] shadow-sm' : 'text-[var(--color-ink-3)]')}>{x.name}</button>)}</div>
          </div>
          <div className="card p-4 mt-2 min-h-[96px]">
            {text ? <p className="naskh text-[15px] leading-[1.95] whitespace-pre-line text-[var(--color-ink)]">{text}</p> : texts[src] ? <p className="text-xs text-[var(--color-ink-3)]">لا نص لهذه الآية في هذا المصدر.</p> : <div className="space-y-2"><div className="skeleton h-4 rounded" /><div className="skeleton h-4 rounded w-5/6" /><div className="skeleton h-4 rounded w-2/3" /></div>}
          </div>
          <p className="text-[10.5px] text-[var(--color-ink-3)] mt-2 leading-relaxed">المصدر: {SOURCES.find((x) => x.id === src).full}. النص منقول كما هو دون تلخيص أو توليد. {supported ? 'قراءة التفسير آلية بصوت الجهاز وليست تسجيلاً بشرياً.' : ''}</p>
        </div>
      )}

      {tab === 'stories' && (
        <div>
          <p className="text-[11px] text-[var(--color-ink-3)] leading-relaxed mb-3">فهرس إرشادي لمواضع القصص في المصحف؛ اختر قصة لتنتقل إلى أول آياتها مع تفسيرها، ثم تابع آيةً آية.</p>
          <div className="flex flex-col gap-2">
            {STORIES.map((st) => <button key={st.id} onClick={() => goStory(st)} className={cx('card p-3 text-right flex items-center gap-3', story?.id === st.id && 'ring-2 ring-[var(--color-brand)] border-transparent')}><span className="flex-1 min-w-0"><span className="block text-sm font-medium truncate">{st.title}</span><span className="block text-[11px] text-[var(--color-ink-3)] mt-0.5 truncate">{st.hint}</span></span><span className="text-[10.5px] text-[var(--color-ink-3)] tabular shrink-0">{ar(st.s)}:{ar(st.from)}{st.to !== st.from ? `–${ar(st.to)}` : ''}</span><ChevronLeft size={16} className="text-[var(--color-ink-3)] shrink-0" /></button>)}
          </div>
        </div>
      )}
    </Sheet>
  )
}
