import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Lightbulb, Bookmark, ChevronRight, ChevronLeft, Type, Palette, Repeat, Gauge, Mic, Headphones, Home, Square, Eye, EyeOff, ChevronsLeft, Link2, ListChecks, SlidersHorizontal, AlertCircle, BookOpenText } from 'lucide-react'
import { Back, Chip, Sheet, Num } from '../components/ui.jsx'
import { IconHome, IconListen, IconTasmee, IconTajweed, IconTadabbur, IconTest, IconMic, IconStop } from '../components/icons.jsx'
import QuranText, { TajweedLegend } from '../components/QuranText.jsx'
import PagedMushaf from '../components/PagedMushaf.jsx'
import ScrollMushaf from '../components/ScrollMushaf.jsx'
import MadaniMushaf from '../components/MadaniMushaf.jsx'
import TadabburSheet from '../components/TadabburSheet.jsx'
import { pageOfAyah, TOTAL_PAGES } from '../lib/pages.js'
import WordSheet from '../components/WordSheet.jsx'
import SpeechConsent from '../components/SpeechConsent.jsx'
import { useSurah, useSurahList } from '../hooks/useSurah.js'
import { useFollowAlong } from '../hooks/useFollowAlong.js'
import { useMicAction } from '../lib/micBus.js'
import { SPEECH_ERRORS } from '../hooks/useSpeech.js'
import { useStore } from '../store/useStore.js'
import { ayahAudioUrl, play, stop, splitWords } from '../lib/quran.js'
import { wordLevel } from '../lib/hifz.js'
import { RECITERS } from '../data/skills.js'
import { ar, cx } from '../lib/format.js'

const MODES = [
  { id: 'free', name: 'القراءة', desc: 'اقرأ من المصحف بهدوء، واضغط أي كلمة لتفصيلها' },
  { id: 'follow', name: 'المتابعة', desc: 'اقرأ بصوتك والمصحف يتبعك كلمة كلمة ويقلّب معك' },
  { id: 'hidden', name: 'التسميع', desc: 'الآيات مخفية؛ اقرأ من حفظك وتنكشف الكلمات كلما أصبت' },
  { id: 'guided', name: 'التدريب الموجّه', desc: 'استمع، كرّر، قارن، حسّن — آية آية' },
]

export default function Mushaf() {
  const { n } = useParams()
  const [sp] = useSearchParams()
  const nav = useNavigate()
  const surah = useSurah(n)
  const list = useSurahList()
  const meta = list.find((s) => s.n === Number(n))
  const { profile, setProfile, bookmarks, toggleBookmark, visit, assessments, wordStats, recordSession, clearWordMistake } = useStore()
  const [sel, setSel] = useState(null)
  const [settings, setSettings] = useState(false)
  const [modes, setModes] = useState(false)
  const [listen, setListen] = useState(false)
  const [playing, setPlaying] = useState(null)
  const [rate, setRate] = useState(1)
  const [repeat, setRepeat] = useState(1)
  const [mode, setMode] = useState(sp.get('mode') || 'free')
  const [guidedIdx, setGuidedIdx] = useState(0)
  const [pageInfo, setPageInfo] = useState({ index: 0, pages: [] })
  const [topAyah, setTopAyah] = useState(1)
  const [peeked, setPeeked] = useState(() => new Set())
  const [result, setResult] = useState(null)
  const [showSimilar, setShowSimilar] = useState(false)
  const [hifzOpts, setHifzOpts] = useState(false)
  const opts = { firstWord: false, markers: true, ...(profile.hifz || {}) }
  const setOpts = (patch) => setProfile({ hifz: { ...opts, ...patch } })
  const [similar, setSimilar] = useState({})
  const playingRef = useRef(null)
  const initialAyah = Number(sp.get('ayah') || 0) || null
  const consent = profile.consent.speech
  const layout = profile.mushafLayout || (profile.mushafPaged ? 'paged' : 'madani')  // madani (صفحات المصحف الحقيقية) | scroll | paged
  // المصحف المجوّد: عرض مستقل بالتلوين التمثيلي (نص مرن)؛ التلاوة العامة والتسميع على مصحف المدينة
  const [tajweedView, setTajweedView] = useState(sp.get('view') === 'tajweed')
  const [tadabbur, setTadabbur] = useState(() => Number(sp.get('tadabbur')) || null)
  const paged = layout === 'paged' && !tajweedView
  const madani = layout === 'madani' && !tajweedView
  // صفحة المصحف الحالية (تخطيط المدينة)
  const [page, setPage] = useState(() => Number(sp.get('page')) || 0)
  const [pageData, setPageData] = useState(null)
  const follow = useFollowAlong(surah)
  const followRef = useRef(follow); followRef.current = follow

  useEffect(() => { visit(Number(n), initialAyah || 1); setSel(null); setResult(null); setPeeked(new Set()) }, [n])
  // عند دخول سورة: الصفحة من الرابط، أو صفحة الآية المطلوبة، أو أول صفحة في السورة (إلا إن كانت الصفحة الحالية تحوي السورة)
  useEffect(() => {
    if (!surah) return
    const fromUrl = Number(sp.get('page')) || 0
    if (fromUrl) { setPage(fromUrl); return }
    const first = surah.ayahs[0].p, last = surah.ayahs.at(-1).p
    if (initialAyah) setPage(pageOfAyah(surah, initialAyah))
    else setPage((p) => (p >= first && p <= last ? p : first))
  }, [surah?.n])
  // الآية المضاءة (متابعة أو استماع) تقلّب الصفحة إليها
  const litAyah = follow.listening ? follow.currentAyah : playing
  useEffect(() => { if (madani && surah && litAyah) { const p = pageOfAyah(surah, litAyah); setPage((cur) => (cur === p ? cur : p)) } }, [litAyah])
  // آية مطلوبة من الرابط أو من ورقة التدبّر داخل السورة نفسها: اقلب الصفحة إليها
  useEffect(() => { const t = tadabbur || initialAyah; if (madani && surah && t) { const p = pageOfAyah(surah, t); setPage((cur) => (cur === p ? cur : p)) } }, [tadabbur, initialAyah, surah?.n])
  // تقليب خارج السورة الحالية (بالسحب): ننتقل إلى سورة الصفحة
  const flipped = useRef(false)
  const onFlip = useCallback((p) => { flipped.current = true; setPage(p) }, [])
  const onPageData = useCallback((d) => {
    setPageData(d)
    if (!flipped.current || follow.listening) return
    flipped.current = false
    const sN = Number(n)
    if (d.p !== page || d.surahs.includes(sN)) return
    const target = d.from[0]
    if (target !== sN) nav(`/quran/${target}?page=${d.p}`, { replace: true })
  }, [n, page, follow.listening, nav])
  const onOtherSurah = useCallback((s, a) => nav(`/quran/${s}?page=${page}`), [nav, page])

  useEffect(() => { const m = sp.get('mode'); if (m && m !== mode) { setMode(m); setResult(null); setPeeked(new Set()) } const t = Number(sp.get('tadabbur')) || 0; if (t) setTadabbur(t) }, [sp])
  useEffect(() => () => { stop(); follow.stop() }, [])
  useEffect(() => { fetch(`${import.meta.env.BASE_URL}data/similar/${n}.json`).then((r) => r.json()).then(setSimilar).catch(() => setSimilar({})) }, [n])

  // ملاحظات آخر تقييم لهذه السورة
  const flagsAssess = useMemo(() => {
    const m = new Map()
    const last = assessments.find((a) => a.surah === Number(n))?.result
    for (const f of last?.findings || []) if (f.i != null) m.set(`${f.ayah}:${f.i}`, f.confidence >= 0.7 ? 'hard' : (m.get(`${f.ayah}:${f.i}`) || 'soft'))
    return m
  }, [n, assessments])
  // ألوان سجل الحفظ
  const levels = useMemo(() => { const m = new Map(); const pre = `${n}:`; for (const [k, v] of Object.entries(wordStats)) if (k.startsWith(pre)) { const l = wordLevel(v); if (l) m.set(k.slice(pre.length), l.level) } return m }, [n, wordStats])
  const similarKeys = useMemo(() => { const s = new Set(); if (!showSimilar) return s; for (const [a, arr] of Object.entries(similar)) for (const p of arr) for (let k = 0; k < p.len; k++) s.add(`${a}:${p.i + k}`); return s }, [similar, showSimilar])

  const reciting = mode === 'follow' || mode === 'hidden'
  const flags = reciting && (follow.listening || result) ? follow.flags : flagsAssess
  const hidden = mode === 'hidden' && !result ? (key, flag) => !flag && !peeked.has(key) && !(opts.firstWord && key.endsWith(':0')) : null
  const colored = (tajweedView || (profile.tajweedColors && layout !== 'madani')) && !hidden

  const startRecite = () => {
    setResult(null); setPeeked(new Set())
    let ayahIdx = 0
    if (paged) { const p = pageInfo.pages[pageInfo.index]; ayahIdx = p ? surah.ayahs.findIndex((a) => a.n === p.from[0]) : 0 }
    else if (madani) { const k = surah.ayahs.findIndex((a) => a.p === page); ayahIdx = k >= 0 ? k : 0 }
    else ayahIdx = surah.ayahs.findIndex((a) => a.n === topAyah)
    follow.start(Math.max(0, ayahIdx))
  }
  const endRecite = async () => {
    await follow.stop()
    await new Promise((r) => setTimeout(r, 150))
    {
      const sum = followRef.current.summary()
      const pre = (k) => `${n}:${k}`
      const peekedKeys = [...peeked]
      const okKeys = sum.okKeys.filter((k) => !peeked.has(k))
      const r = { id: `s-${Date.now()}`, mode, surah: Number(n), from: sum.from, toAyah: sum.toAyah, words: okKeys.length + sum.missedKeys.length, ok: okKeys.length, missed: sum.missedKeys.length, peeked: peekedKeys.length, extra: sum.extra, durationMs: sum.durationMs, okKeys: okKeys.map(pre), missedKeys: sum.missedKeys.map(pre), peekedKeys: peekedKeys.map(pre) }
      if (r.words > 0) recordSession(r)
      setResult({ ...r, missedWords: sum.missedKeys.concat(peekedKeys).map((k) => { const [a, i] = k.split(':').map(Number); const ay = surah.ayahs.find((x) => x.n === a); return { a, i, w: ay ? splitWords(ay.t)[i] : '' } }) })
    }
  }
  const peekWord = () => { if (follow.active) setPeeked((s) => new Set(s).add(follow.active)) }
  const peekAyah = () => { if (!follow.active) return; const [a, i] = follow.active.split(':').map(Number); const ay = surah.ayahs.find((x) => x.n === a); if (!ay) return; setPeeked((s) => { const m = new Set(s); for (let k = i; k < splitWords(ay.t).length; k++) m.add(`${a}:${k}`); return m }) }
  useEffect(() => { if (follow.reachedEnd && follow.listening) endRecite() }, [follow.reachedEnd])
  // الميكروفون المركزي = زر التلاوة داخل المصحف (يبدأ التسميع أو المتابعة من هذه الصفحة، وينهيها)
  const micPress = useCallback(() => {
    if (follow.listening) { endRecite(); return }
    const target = mode === 'hidden' ? 'hidden' : 'follow'
    if (mode !== target) setMode(target)
    if (!follow.speech.supported || consent === undefined || consent === false) return // الشريط يعرض السبب أو طلب الموافقة
    startRecite()
  })
  const micLabel = mode === 'hidden' ? 'ابدأ التسميع' : 'اقرأ بصوتك'
  useMicAction(surah && mode !== 'guided' ? micPress : null, follow.listening ? 'listening' : 'idle', micLabel)
  const [quiet, setQuiet] = useState(false)
  useEffect(() => { if (!follow.listening) { setQuiet(false); return } const t = setTimeout(() => setQuiet(follow.tokens.length === 0), 5000); return () => clearTimeout(t) }, [follow.listening, follow.tokens.length])

  const playAyah = (a, times = repeat) => {
    stop(); setPlaying(a.n); playingRef.current = a.n
    let left = times
    const go = () => play(ayahAudioUrl(profile.reciter, a.g), { rate, onEnd: (err) => { if (err || playingRef.current !== a.n) return; left--; if (left > 0) go(); else { const nx = surah.ayahs.find((x) => x.n === a.n + 1); if (nx && mode !== 'guided') playAyah(nx, times); else { setPlaying(null); playingRef.current = null } } } })
    go()
  }
  const stopAll = () => { stop(); setPlaying(null); playingRef.current = null }
  const switchMode = (next) => { setMode(next); stopAll(); follow.stop(); setResult(null); setPeeked(new Set()) }
  const bookmarked = bookmarks.some((b) => b.surah === Number(n) && b.ayah === 1)
  const basmalah = Number(n) !== 1 && Number(n) !== 9
  const goNext = Number(n) < 114 ? () => nav(`/quran/${Number(n) + 1}`) : null
  const goPrev = Number(n) > 1 ? () => nav(`/quran/${Number(n) - 1}`) : null
  const selKey = sel ? `${n}:${sel.ayah.n}:${sel.i}` : null
  const selHistory = sel && wordStats[selKey] ? { ...wordLevel(wordStats[selKey]), sessions: wordStats[selKey].sessions } : null
  const selSimilar = sel ? similar[sel.ayah.n] || [] : []

  // ——— الواجهة الطافية: تظهر بلمسة وتختفي وحدها ———
  const [chrome, setChrome] = useState(true)
  const timer = useRef(null)
  const arm = useCallback((ms = 3500) => { clearTimeout(timer.current); timer.current = setTimeout(() => setChrome(false), ms) }, [])
  const showChrome = useCallback((ms) => { setChrome(true); arm(ms) }, [arm])
  const toggleChrome = useCallback(() => setChrome((c) => { if (c) { clearTimeout(timer.current); return false } arm(); return true }), [arm])
  const sheetOpen = !!sel || settings || modes || listen || hifzOpts || !!result || tadabbur != null
  const needsSetup = reciting && !follow.listening && !result && (mode === 'hidden' || consent !== true || !follow.speech.supported)
  const mustPin = needsSetup // قبل بدء التسميع (أو مع موافقة/دعم ناقص) تبقى الأدوات ظاهرة؛ وإلا بدت الصفحة المخفية فارغة بلا تفسير
  const pinChrome = sheetOpen || mode === 'guided' || mustPin
  const chromeVisible = chrome || pinChrome
  useEffect(() => { showChrome(2500); return () => clearTimeout(timer.current) }, [n])
  const firstPin = useRef(true)
  useEffect(() => { if (firstPin.current) { firstPin.current = false; return } if (pinChrome) clearTimeout(timer.current); else showChrome() }, [pinChrome])
  const onTap = (e) => { if (e.target.closest('button, a, input, textarea, [data-nochrome]')) return; toggleChrome() }
  const onUserScroll = useCallback(() => { if (!pinChrome) { clearTimeout(timer.current); setChrome(false) } }, [pinChrome])

  // موضع القراءة الحالي (أول آية ظاهرة أو أول آية في الصفحة المقلّبة)
  const curAyahN = paged ? pageInfo.pages[pageInfo.index]?.from[0] : madani ? surah?.ayahs.find((a) => a.p === page)?.n : topAyah
  const curAyah = surah?.ayahs.find((a) => a.n === curAyahN)
  const posLine = meta ? `الجزء ${ar(curAyah?.j || meta.juz)}${madani && page ? ` · صفحة ${ar(page)}` : curAyah?.p ? ` · صفحة ${ar(curAyah.p)}` : ''}${curAyahN ? ` · آية ${ar(curAyahN)}` : ''}` : ''
  const showLegend = chromeVisible && mode !== 'guided' && (colored || flags.size > 0 || levels.size > 0)
  const listening = follow.listening
  useEffect(() => { if (listening && (quiet || follow.speech.error)) showChrome(6000) }, [quiet, follow.speech.error])
  const openTadabbur = () => setTadabbur(curAyahN || initialAyah || 1)
  const showMic = mode !== 'guided' && (chromeVisible || listening)
  // لحظات مميِّزة: توهّج عند بدء الاستماع، واهتزاز خفيف مع النتيجة
  const [burst, setBurst] = useState(0)
  useEffect(() => { if (listening) setBurst((b) => b + 1) }, [listening])
  useEffect(() => { if (!result) return; const perfect = result.words > 0 && result.missed + result.peeked === 0; try { navigator.vibrate?.(perfect ? [14, 70, 14, 70, 24] : 12) } catch {} }, [result])
  const hide = (v, dir = 'down') => (v ? 'opacity-100 translate-y-0' : cx('opacity-0 pointer-events-none', dir === 'down' ? 'translate-y-4' : '-translate-y-3'))

  const railBtn = (Icon, label, onClick, on, key) => (
    <button key={key || label} onClick={onClick} className={cx('flex flex-col items-center justify-center gap-1 h-full pb-2 text-[9.5px] font-medium transition active:scale-95', on ? 'rail-on text-[var(--color-brand)] dark:text-[#9CCDB9]' : 'text-[var(--color-ink-3)]')}>
      <Icon size={21} strokeWidth={on ? 2.1 : 1.7} /><span className="whitespace-nowrap">{label}</span>
    </button>
  )

  return (
    <div className="flex-1 relative min-h-0 overflow-hidden bg-[var(--color-bg)]">
      <div className="absolute inset-0 pattern opacity-70 pointer-events-none" />
      {listening && <div className="listen-edge z-10" />}
      {burst > 0 && listening && <span key={burst} className="listen-burst z-10" />}

      {/* المتن: الشاشة كلها قرآن */}
      <div className="absolute inset-0" onClick={onTap}>
        {mode === 'guided' ? (
          <div className="absolute inset-0 overflow-y-auto no-scrollbar px-5" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 84px)', paddingBottom: 'calc(env(safe-area-inset-bottom) + 140px)' }}>
            {surah ? <GuidedView surah={surah} idx={guidedIdx} setIdx={setGuidedIdx} playing={playing} playAyah={playAyah} stopAll={stopAll} colors={profile.tajweedColors} scale={profile.fontScale} onWord={(w) => setSel(w)} nav={nav} /> : <div className="skeleton h-24 rounded-lg" />}
          </div>
        ) : madani ? (
          <div className="absolute inset-0" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 86px)' }}>
            <MadaniMushaf page={page || surah?.ayahs[0]?.p || 1} onPage={onFlip} surahN={Number(n)} flags={flags} levels={levels} similar={similarKeys} hidden={hidden} hideMarkers={mode === 'hidden' && !result && !opts.markers} highlightAyah={litAyah} active={listening ? follow.active : sel ? `${sel.ayah.n}:${sel.i}` : null} onWord={(w) => setSel(w)} onAyah={(a) => setTadabbur(a.n)} onOtherSurah={onOtherSurah} onPageData={onPageData} />
          </div>
        ) : paged ? (
          <div className="absolute inset-x-5" style={{ top: 'calc(env(safe-area-inset-top) + 84px)', bottom: 'calc(env(safe-area-inset-bottom) + 108px)' }}>
            <PagedMushaf surah={surah} scale={profile.fontScale} colors={colored} flags={flags} levels={levels} similar={similarKeys} hidden={hidden} hideMarkers={mode === 'hidden' && !result && !opts.markers} highlightAyah={listening ? follow.currentAyah : playing} active={listening ? follow.active : sel ? `${sel.ayah.n}:${sel.i}` : null} onWord={(w) => setSel(w)} onAyah={(a) => setTadabbur(a.n)} press="long" basmalah={basmalah} initialAyah={initialAyah} onIndex={(index, pages) => setPageInfo({ index, pages })} onNextSurah={goNext} onPrevSurah={goPrev} footer />
          </div>
        ) : (
          <ScrollMushaf surah={surah} title={surah?.name || meta?.name} sub={meta ? `${meta.type} · ${ar(meta.count)} آيات` : ''} scale={profile.fontScale} colors={colored} flags={flags} levels={levels} similar={similarKeys} hidden={hidden} hideMarkers={mode === 'hidden' && !result && !opts.markers} highlightAyah={listening ? follow.currentAyah : playing} active={listening ? follow.active : sel ? `${sel.ayah.n}:${sel.i}` : null} onWord={(w) => setSel(w)} onAyah={(a) => setTadabbur(a.n)} press="long" basmalah={basmalah} initialAyah={initialAyah} onTopAyah={setTopAyah} onUserScroll={onUserScroll} onNextSurah={goNext} onPrevSurah={goPrev} />
        )}
      </div>

      {listening && !chromeVisible && (
        <button data-nochrome onClick={() => showChrome()} className="absolute z-20 left-3 flex items-center gap-1.5 rounded-full bg-[var(--color-surface)]/88 backdrop-blur-md border border-[var(--color-line)] ps-2 pe-2.5 py-1 text-[10.5px] text-[var(--color-ink-2)] tabular" style={{ top: 'calc(env(safe-area-inset-top) + 10px)' }} aria-label="يستمع — اضغط للأدوات"><span className="w-2 h-2 rounded-full bg-[var(--color-rose)] animate-pulse" />{ar(follow.stats.ok + follow.stats.near)}{follow.stats.miss ? ` · ${ar(follow.stats.miss)} ✗` : ''}</button>
      )}
      {/* الشريط العلوي */}
      <div data-nochrome onPointerDownCapture={() => !pinChrome && arm()} className={cx('absolute top-0 inset-x-0 z-20 transition-all duration-300 ease-out', hide(chromeVisible, 'up'))} style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="mx-3 mt-3 h-14 rounded-[22px] bg-[var(--color-surface)]/88 backdrop-blur-xl border border-[var(--color-line)] shadow-[0_10px_30px_-14px_rgba(14,33,27,.35)] flex items-center gap-1 px-1.5">
          <Back to="/quran" />
          <button onClick={() => setModes(true)} className="flex-1 min-w-0 text-right">
            <span className="block text-[16px] font-semibold leading-tight truncate">{meta?.name || ''}{tajweedView ? <span className="ms-2 text-[10px] font-medium text-[var(--color-gold-600)] align-middle">المصحف المجوّد</span> : null}</span>
            <span className="block text-[10.5px] text-[var(--color-ink-3)] truncate tabular">{posLine}{mode !== 'free' ? ` · ${MODES.find((m) => m.id === mode).name}` : ''}</span>
          </button>
          <button onClick={() => toggleBookmark(Number(n), 1)} className="w-10 h-10 rounded-full grid place-items-center hover:bg-[var(--color-surface-2)]" aria-label="علامة"><Bookmark size={18} className={bookmarked ? 'text-[var(--color-gold-600)]' : ''} fill={bookmarked ? 'currentColor' : 'none'} /></button>
          <button onClick={() => setSettings(true)} className="w-10 h-10 rounded-full grid place-items-center hover:bg-[var(--color-surface-2)]" aria-label="إعدادات"><Type size={18} /></button>
        </div>
        {showLegend && (
          <div className="mx-3 mt-1.5 h-7 px-3 rounded-full bg-[var(--color-surface)]/80 backdrop-blur-md border border-[var(--color-line)] flex items-center gap-3 overflow-x-auto no-scrollbar text-[10.5px] text-[var(--color-ink-3)]">
            {levels.size > 0 && <span className="flex items-center gap-1 shrink-0"><span className="w-2.5 h-2.5 rounded lvl-red" /><span className="w-2.5 h-2.5 rounded lvl-orange" /><span className="w-2.5 h-2.5 rounded lvl-yellow" /><span className="w-2.5 h-2.5 rounded lvl-green" /> سجل الحفظ ({ar(levels.size)} كلمة)</span>}
            {colored && <TajweedLegend />}
            {reciting && follow.harakaNotes.size > 0 && <span className="flex items-center gap-1.5 shrink-0"><span className="w-3 border-b-2 border-dotted border-[var(--color-gold)]" /> ملاحظة حركات (تقديري)</span>}
            {flags.size > 0 && !reciting && <span className="flex items-center gap-1.5 shrink-0"><span className="w-3 h-[3px] rounded bg-[var(--color-rose)]" /> كلمات عليها ملاحظة من آخر تقييم</span>}
          </div>
        )}
      </div>

      {/* الأسفل: تنبيهات التلاوة، الميكروفون، ثم شريط الأدوات أو شريط الاستماع */}
      <div data-nochrome onPointerDownCapture={() => !pinChrome && arm()} className="absolute inset-x-0 bottom-0 z-20 flex flex-col items-center pointer-events-none safe-b">
        {needsSetup && (
          <div className={cx('pointer-events-auto w-full px-3 mb-2 transition-all duration-300', hide(chromeVisible))}>
            {consent === undefined && follow.speech.supported ? <div className="max-h-56 overflow-y-auto rounded-2xl"><SpeechConsent /></div>
              : !follow.speech.supported ? <div className="rounded-2xl bg-[var(--color-surface)]/92 backdrop-blur-xl border border-[var(--color-line)] px-3 py-2 text-[11px] text-[var(--color-ink-2)] flex items-start gap-2"><AlertCircle size={14} className="shrink-0 mt-0.5 text-[var(--color-rose)]" /> التعرّف الصوتي غير متاح في هذا المتصفح، فلا يمكن المتابعة أو التسميع هنا. جرّب Safari أو Chrome.</div>
              : consent === false ? <div className="rounded-2xl bg-[var(--color-surface)]/92 backdrop-blur-xl border border-[var(--color-line)] px-3 py-2 text-[11px] text-[var(--color-ink-2)]">التتبع الصوتي متوقف من الإعدادات؛ فعّله لتبدأ.</div>
              : <div className="mx-auto w-fit max-w-full rounded-full bg-[var(--color-surface)]/92 backdrop-blur-xl border border-[var(--color-line)] ps-3 pe-1.5 py-1 flex items-center gap-2 text-[11px] text-[var(--color-ink-2)]"><EyeOff size={13} className="text-[var(--color-brand)] shrink-0" /><span>الآيات مخفية؛ اضغط الميكروفون واقرأ من حفظك</span><button onClick={() => setHifzOpts(true)} className="w-7 h-7 rounded-full grid place-items-center hover:bg-[var(--color-surface-2)]" aria-label="خيارات التسميع"><SlidersHorizontal size={13} /></button></div>}
          </div>
        )}
        {mode !== 'guided' && (
          <button onClick={micPress} style={{ transitionProperty: 'opacity, transform, background-color' }} aria-label={listening ? 'إنهاء' : micLabel} className={cx('pointer-events-auto relative w-16 h-16 rounded-full grid place-items-center text-white transition-all duration-300 active:scale-95 ring-[6px] ring-[var(--color-bg)] z-10', !chromeVisible && 'opacity-0 pointer-events-none translate-y-4', listening ? 'bg-[var(--color-rose)] shadow-[0_14px_30px_-10px_rgba(180,101,91,.8)] mb-2' : 'bg-[radial-gradient(circle_at_30%_25%,#3F7A64,#234D3E_60%,#1B3D31)] shadow-[0_14px_30px_-10px_rgba(35,77,62,.75)] -mb-7', !showMic && 'opacity-0 translate-y-3 !pointer-events-none')}>
            {listening ? <span className="absolute inset-0 rounded-full border-2 border-[var(--color-rose)]" style={{ animation: 'pulse-ring 1.4s ease-out infinite' }} /> : <span className="absolute inset-[-3px] rounded-full border border-[var(--color-gold)]/70" />}
            {listening ? <IconStop size={22} fill="currentColor" /> : <IconMic size={27} strokeWidth={1.9} />}
          </button>
        )}
        {listening ? (
          <div className={cx('pointer-events-auto w-full px-3 pb-3 transition-all duration-300', hide(chromeVisible))}>
            <div className="rounded-2xl bg-[var(--color-surface)]/92 backdrop-blur-xl border border-[var(--color-line)] shadow-[0_10px_30px_-14px_rgba(14,33,27,.35)] px-3 py-2">
              <div className="flex items-center gap-2">
                <span className="chip chip-rose !text-[10px] shrink-0"><span className="w-1.5 h-1.5 rounded-full bg-[var(--color-rose)] animate-pulse" /> يستمع</span>
                {mode === 'hidden' && <>
                  <button onClick={peekWord} className="chip !text-[10px]" title="كشف الكلمة التالية"><Eye size={12} /> كلمة</button>
                  <button onClick={peekAyah} className="chip !text-[10px]" title="كشف بقية الآية"><ChevronsLeft size={12} /> الآية</button>
                </>}
                <span className="flex-1 min-w-0 text-[10.5px] text-[var(--color-ink-3)] heard-strip">{follow.tokens.length ? follow.tokens.slice(-6).join(' ') : 'اقرأ بصوت واضح…'}</span>
                <span className="chip chip-brand !text-[10px] tabular shrink-0">{ar(follow.stats.ok + follow.stats.near)}{follow.stats.miss ? ` · ${ar(follow.stats.miss)} ✗` : ''}</span>
              </div>
              {(quiet || follow.speech.error) && <p className="mt-1.5 text-[10px] text-[var(--color-ink-3)] flex items-center gap-1"><AlertCircle size={11} className="text-[var(--color-amber)]" /> {follow.speech.error ? SPEECH_ERRORS[follow.speech.error] || follow.speech.error : 'لم يصل نص بعد'} · المحرك: {follow.speech.engine} · نتائج {ar(follow.speech.events)}{follow.speech.engineId === 'server' ? ` · وصل ${ar((follow.speech.stats?.sec || 0).toFixed(0))}ث صوت · ذروة ${ar(Math.round((follow.speech.stats?.peak || 0) * 1000))} · ${follow.speech.stats?.path === 'rec' ? 'مسجّل' : 'PCM'} · زمن ${ar(follow.speech.stats?.ms || 0)}م‌ث` : ` · دورات ${ar(follow.speech.restarts + 1)}`}</p>}
            </div>
          </div>
        ) : (
          <div className={cx('pointer-events-auto w-full px-3 pb-3 transition-all duration-300 ease-out', hide(chromeVisible))}>
            <div className="h-[66px] rounded-[26px] bg-[var(--color-surface)]/88 backdrop-blur-xl border border-[var(--color-line)] shadow-[0_10px_30px_-12px_rgba(14,33,27,.35)] grid grid-cols-7 items-end px-1">
              {railBtn(IconHome, 'الرئيسية', () => nav('/home'))}
              {railBtn(IconListen, playing ? `آية ${ar(playing)}` : 'استماع', () => setListen(true), !!playing)}
              {railBtn(IconTasmee, 'التسميع', () => switchMode(mode === 'hidden' ? 'free' : 'hidden'), mode === 'hidden')}
              <div className="relative h-full flex items-end justify-center pb-1">{mode !== 'guided' && <span className="text-[9px] font-medium text-[var(--color-ink-3)] whitespace-nowrap">{micLabel}</span>}</div>
              {railBtn(IconTajweed, tajweedView ? 'المصحف' : 'التجويد', () => { setTajweedView((v) => !v); setSel(null) }, tajweedView)}
              {railBtn(IconTadabbur, 'تدبّر', openTadabbur, tadabbur != null)}
              {railBtn(IconTest, 'اختبرني', () => nav(`/test?surah=${n}`))}
            </div>
          </div>
        )}
      </div>

      <WordSheet sel={sel} surah={surah ? { ...surah, name: meta?.name } : null} onClose={() => setSel(null)} flagged={sel ? flags.get(`${sel.ayah.n}:${sel.i}`) : null} notes={sel && reciting ? follow.harakaNotes.get(`${sel.ayah.n}:${sel.i}`) : null} history={selHistory} similar={selSimilar} onClear={(idx) => clearWordMistake(selKey, idx)} />

      <Sheet open={!!result} onClose={() => setResult(null)} title={mode === 'hidden' ? 'نتيجة التسميع' : 'نتيجة المتابعة'}>
        {result && (
          <div>
            <div className={cx('card-brand p-4 grain', result.missed + result.peeked === 0 && result.words > 0 && '!bg-[var(--color-sage)] perfect-glow')}>
              <p className="text-xs opacity-75">ما سمعناه</p>
              <p className="text-xl font-semibold mt-1">{result.words === 0 ? 'لم نتعرّف على تلاوة' : result.missed + result.peeked === 0 ? 'أصبت الكلمات كلها' : `${ar(result.missed + result.peeked)} من ${ar(result.words)} كلمة تحتاج مراجعة`}</p>
              <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]"><span className="chip !bg-white/15 !border-white/20 !text-white">✓ <Num v={result.ok} /> صحيحة</span><span className="chip !bg-white/15 !border-white/20 !text-white">✗ <Num v={result.missed} /> لم تصل</span>{mode === 'hidden' && <span className="chip !bg-white/15 !border-white/20 !text-white"><Eye size={10} /> {ar(result.peeked)} مكشوفة</span>}{result.extra > 0 && <span className="chip !bg-white/15 !border-white/20 !text-white">{ar(result.extra)} خارج النص</span>}</div>
            </div>
            {reciting && follow.harakaStats.supported && (
              <div className="mt-3 card p-3">
                <div className="flex items-center gap-2"><p className="text-xs font-semibold flex-1">فحص الحركات <span className="text-[var(--color-ink-3)] font-normal">(تقديري)</span></p>{follow.harakaStats.pending > 0 && <span className="chip !text-[10px]">يُفحص…</span>}</div>
                {follow.harakaStats.checked === 0 && follow.harakaStats.pending === 0 ? <p className="text-[11px] text-[var(--color-ink-3)] mt-1">لم تُفحص آية مكتملة (يُفحص ما قُرئ كاملاً بلا كلمة ناقصة).</p>
                  : follow.harakaNotes.size === 0 && follow.harakaStats.pending === 0 ? <p className="text-[12px] mt-1">حركات {ar(follow.harakaStats.checked)} آية مطابقة للمصحف، ما شاء الله.</p>
                  : <div className="mt-1.5 flex flex-wrap gap-1.5">{[...follow.harakaNotes.entries()].map(([k, nts]) => { const [a, i] = k.split(':').map(Number); const ay = surah.ayahs.find((x) => x.n === a); const w = ay ? splitWords(ay.t)[i] : ''; return <button key={k} onClick={() => { setResult(null); setSel({ ayah: ay, i, word: w }) }} className="chip quran !text-base !border-[color-mix(in_oklab,var(--color-gold)_55%,transparent)]" title={nts.map((x) => x.text).join(' · ')}>{w}</button> })}</div>}
                {follow.harakaNotes.size > 0 && <p className="text-[10.5px] text-[var(--color-ink-3)] mt-2">اضغط الكلمة لترى أي حركة اختلفت. الفحص آلي وقد يخطئ؛ لا يُحتسب في سجل الحفظ.</p>}
              </div>
            )}
            {result.missedWords.length > 0 && <div className="mt-3"><p className="text-xs font-semibold text-[var(--color-ink-3)] mb-1.5">كلمات للمراجعة</p><div className="flex flex-wrap gap-1.5">{result.missedWords.map((w) => <button key={`${w.a}:${w.i}`} onClick={() => { const ay = surah.ayahs.find((x) => x.n === w.a); setResult(null); setSel({ ayah: ay, i: w.i, word: w.w }) }} className="chip quran !text-base">{w.w} <span className="text-[9px] font-sans opacity-60">{ar(w.a)}</span></button>)}</div></div>}
            <p className="text-[11px] text-[var(--color-ink-3)] mt-3 leading-relaxed">{mode === 'hidden' ? 'أخطاء التسميع تُسجَّل في سجل الحفظ وتلوّن الكلمات على المصحف حتى تقرأها صحيحة في جلسات منفصلة.' : 'المتابعة لا تُحتسب في سجل الحفظ؛ فعّل «التسميع» لتقرأ من الذاكرة.'} الحكم على المخارج والتجويد يبقى للمعلّم.</p>
            <div className="mt-4 grid grid-cols-2 gap-2"><button className="btn btn-primary text-sm" onClick={() => { setResult(null); startRecite() }}><Repeat size={15} /> مرة أخرى</button><button className="btn btn-ghost text-sm" onClick={() => setResult(null)}>إغلاق</button></div>
          </div>
        )}
      </Sheet>

      <Sheet open={hifzOpts} onClose={() => setHifzOpts(false)} title="خيارات التسميع">
        <div className="flex flex-col gap-2">
          <button onClick={() => setOpts({ firstWord: !opts.firstWord })} className={cx('card p-4 text-right flex items-center gap-3', opts.firstWord && 'ring-2 ring-[var(--color-brand)] border-transparent')}><span className="flex-1"><span className="block text-sm font-medium">إظهار أول كلمة من كل آية</span><span className="block text-xs text-[var(--color-ink-3)] mt-0.5">مفتاح للآية للمبتدئ في الحفظ؛ أطفئه للتسميع الصارم</span></span><Chip tone={opts.firstWord ? 'brand' : ''}>{opts.firstWord ? 'مفعّل' : 'مطفأ'}</Chip></button>
          <button onClick={() => setOpts({ markers: !opts.markers })} className={cx('card p-4 text-right flex items-center gap-3', !opts.markers && 'ring-2 ring-[var(--color-brand)] border-transparent')}><span className="flex-1"><span className="block text-sm font-medium">إخفاء أرقام الآيات أيضاً</span><span className="block text-xs text-[var(--color-ink-3)] mt-0.5">اختبار أشد: لا تعرف أين تنتهي الآية ولا كم بقي في الصفحة</span></span><Chip tone={!opts.markers ? 'brand' : ''}>{!opts.markers ? 'مفعّل' : 'مطفأ'}</Chip></button>
        </div>
        <p className="text-[11px] text-[var(--color-ink-3)] mt-4 leading-relaxed">الكلمات المخفية لا تترك أثراً يدل على طولها أو عددها؛ تظهر تدريجياً كلما تعرّف عليها محرك الكلام، وما فاتك يظهر بخط أحمر، وما كشفته بنفسك يُحتسب خطأً.</p>
      </Sheet>

      <Sheet open={listen} onClose={() => setListen(false)} title="استماع إلى القارئ">
        <div className="flex gap-2 mb-3">
          <button onClick={() => setRate(rate === 1 ? 0.8 : rate === 0.8 ? 0.65 : 1)} className="chip"><Gauge size={13} /> السرعة {rate === 1 ? 'عادية' : rate === 0.8 ? 'بطيئة' : 'تعليمية'}</button>
          <button onClick={() => setRepeat(repeat === 1 ? 3 : repeat === 3 ? 5 : 1)} className="chip"><Repeat size={13} /> تكرار ×{ar(repeat)}</button>
          {playing && <button onClick={stopAll} className="chip chip-rose ms-auto"><Square size={12} /> إيقاف</button>}
        </div>
        <p className="text-[11px] text-[var(--color-ink-3)] mb-2">يتابع القارئ الآيات تباعاً، والصفحة تمشي معه.</p>
        <div className="flex flex-wrap gap-2 max-h-72 overflow-y-auto">
          {surah?.ayahs.map((a) => <button key={a.n} onClick={() => { playing === a.n ? stopAll() : playAyah(a); setListen(false) }} className={cx('chip', playing === a.n && 'chip-brand')}>آية {ar(a.n)}</button>)}
        </div>
      </Sheet>

      <Sheet open={modes} onClose={() => setModes(false)} title="وضع التلاوة">
        <div className="flex flex-col gap-2">
          {MODES.map((m) => <button key={m.id} onClick={() => { switchMode(m.id); setModes(false) }} className={cx('card p-4 text-right', mode === m.id && 'ring-2 ring-[var(--color-brand)] border-transparent')}><p className="font-medium text-sm">{m.name}</p><p className="text-xs text-[var(--color-ink-3)] mt-0.5">{m.desc}</p></button>)}
        </div>
      </Sheet>

      <TadabburSheet open={tadabbur != null} onClose={() => setTadabbur(null)} surah={surah} surahName={meta?.name} ayahN={tadabbur || 1} onAyah={setTadabbur} reciter={profile.reciter} />

      <Sheet open={settings} onClose={() => setSettings(false)} title="إعدادات القراءة">
        <button onClick={() => setShowSimilar(!showSimilar)} className={cx('card p-3 text-right flex items-center gap-3 w-full mb-3', showSimilar && 'ring-2 ring-[var(--color-brand)] border-transparent')}><Link2 size={18} className="text-[var(--color-brand)] shrink-0" /><span className="flex-1"><span className="block text-sm font-medium">إبراز المتشابهات</span><span className="block text-xs text-[var(--color-ink-3)] mt-0.5">خط منقّط تحت المواضع المتشابهة لفظاً في السورة</span></span><Chip tone={showSimilar ? 'brand' : ''}>{showSimilar ? 'مفعّل' : 'مطفأ'}</Chip></button>
        <p className="text-sm font-medium mb-2">شكل المصحف</p>
        <div className="flex gap-1 bg-[var(--color-surface-2)] p-1 rounded-full mb-2">{[['madani', 'مصحف المدينة'], ['scroll', 'صفحة طويلة'], ['paged', 'صفحات مرنة']].map(([id, label]) => <button key={id} onClick={() => setProfile({ mushafLayout: id })} className={cx('flex-1 py-1.5 rounded-full text-xs font-medium', layout === id ? 'bg-[var(--color-surface)] shadow-sm' : 'text-[var(--color-ink-3)]')}>{label}</button>)}</div>
        <p className="text-[11px] text-[var(--color-ink-3)] mb-3 leading-relaxed">{layout === 'madani' ? 'صفحات مصحف المدينة النبوية كما طُبعت (٦٠٤ صفحات، ١٥ سطراً) بخط مجمع الملك فهد؛ تُقلَّب بالسحب، وحجم الخط يتبع الشاشة. تلوين التجويد التمثيلي غير متاح في هذا الشكل.' : layout === 'scroll' ? 'السورة صفحة واحدة طويلة تُمرَّر.' : 'صفحات تملأ الشاشة بحجم الخط الذي تختاره.'}</p>
        <button hidden onClick={() => setProfile({ mushafPaged: !paged })} className={cx('card p-4 text-right flex items-center gap-3 w-full', paged && 'ring-2 ring-[var(--color-brand)] border-transparent')}><BookOpenText size={18} className="text-[var(--color-brand)] shrink-0" /><span className="flex-1"><span className="block text-sm font-medium">تقليب الصفحات</span><span className="block text-xs text-[var(--color-ink-3)] mt-0.5">{paged ? 'صفحات تملأ الشاشة وتُقلَّب بالسحب' : 'المصحف صفحة واحدة طويلة تُمرَّر؛ فعّل التقليب إن أحببت'}</span></span><Chip tone={paged ? 'brand' : ''}>{paged ? 'مفعّل' : 'مطفأ'}</Chip></button>
        <label className="block text-sm font-medium mt-5">حجم الخط</label>
        <input type="range" min="0.8" max="1.6" step="0.05" value={profile.fontScale} onChange={(e) => setProfile({ fontScale: Number(e.target.value) })} className="w-full mt-2" />
        <p className="quran text-center mt-2" style={{ fontSize: `${1.65 * profile.fontScale}rem` }}>ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ</p>
        <p className="text-sm font-medium mt-5 mb-2">القارئ</p>
        <div className="flex flex-col gap-2">{RECITERS.map((r) => <button key={r.id} onClick={() => setProfile({ reciter: r.id })} className={cx('card p-3 flex items-center justify-between text-right', profile.reciter === r.id && 'ring-2 ring-[var(--color-brand)] border-transparent')}><span><span className="block text-sm font-medium">{r.name}</span><span className="block text-[11px] text-[var(--color-ink-3)]">{r.style}</span></span>{profile.reciter === r.id && <Chip tone="brand">مختار</Chip>}</button>)}</div>
        <p className="text-[11px] text-[var(--color-ink-3)] mt-4">الصوت من تسجيلات موثّقة (cdn.islamic.network). تغيير السرعة يحافظ على طبقة الصوت دون تغيير زمن المد النسبي.</p>
      </Sheet>
    </div>
  )
}

function GuidedView({ surah, idx, setIdx, playing, playAyah, stopAll, colors, scale, onWord, nav }) {
  const a = surah.ayahs[idx]
  const [step, setStep] = useState(0)
  const steps = ['استمع', 'كرّر', 'قارن']
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <button onClick={() => { setIdx(Math.max(0, idx - 1)); setStep(0) }} disabled={idx === 0} className="w-9 h-9 rounded-full card grid place-items-center disabled:opacity-30"><ChevronRight size={18} /></button>
        <p className="text-xs text-[var(--color-ink-3)]">آية {ar(a.n)} من {ar(surah.ayahs.length)}</p>
        <button onClick={() => { setIdx(Math.min(surah.ayahs.length - 1, idx + 1)); setStep(0) }} disabled={idx === surah.ayahs.length - 1} className="w-9 h-9 rounded-full card grid place-items-center disabled:opacity-30"><ChevronLeft size={18} /></button>
      </div>
      <QuranText ayahs={[a]} scale={scale * 1.15} colors={colors} highlightAyah={playing} onWord={onWord} className="!text-center" />
      <div className="mt-4 flex gap-1 bg-[var(--color-surface-2)] p-1 rounded-full">{steps.map((s, i) => <button key={s} onClick={() => setStep(i)} className={cx('flex-1 py-1.5 rounded-full text-xs font-medium', step === i ? 'bg-[var(--color-surface)] shadow-sm' : 'text-[var(--color-ink-3)]')}>{s}</button>)}</div>
      <div className="mt-4 text-center">
        {step === 0 && <button onClick={() => (playing === a.n ? stopAll() : playAyah(a, 1))} className="btn btn-primary"><Headphones size={16} /> {playing === a.n ? 'إيقاف' : 'استمع إلى القارئ'}</button>}
        {step === 1 && <button onClick={() => nav(`/coach?surah=${surah.n}&ayah=${a.n}`)} className="btn btn-gold"><Mic size={16} /> سجّل تكرارك</button>}
        {step === 2 && <p className="text-sm text-[var(--color-ink-2)]">بعد التسجيل، تظهر المقارنة بين تلاوتك والقارئ كلمة بكلمة في شاشة التصحيح.</p>}
      </div>
    </div>
  )
}
