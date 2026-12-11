import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import QuranText from './QuranText.jsx'
import { splitWords } from '../lib/quran.js'
import { ar, cx } from '../lib/format.js'
import { cancelPress } from '../lib/longPress.js'

const BASMALAH = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ'

/**
 * مصحف بصفحات تملأ الشاشة بالضبط.
 * الطريقة: نرسم السورة كاملة في طبقة خفية بنفس العرض والخط، نقرأ موضع كل كلمة (offsetTop) فنعرف الأسطر،
 * ثم نوزّع الأسطر على صفحات بقدر ارتفاع الصفحة. كل صفحة تعرض مدى كلمات [from..to] فتنكسر الأسطر كما قيست.
 */
export default function PagedMushaf({ surah, scale = 1, colors, flags, levels, similar, hidden, hideMarkers, highlightAyah, active, onWord, onAyah, press, basmalah, initialAyah, onIndex, className, footer = true, onNextSurah, onPrevSurah }) {
  const box = useRef(null), meas = useRef(null)
  const [dims, setDims] = useState({ w: 0, h: 0 })
  const [pages, setPages] = useState([])
  const [index, setIndex] = useState(0)
  const [fontsTick, setFontsTick] = useState(0)

  useEffect(() => { document.fonts?.ready.then(() => setFontsTick((t) => t + 1)) }, [])
  useEffect(() => {
    if (!box.current) return
    const ro = new ResizeObserver(([e]) => { const r = e.contentRect; setDims((d) => (Math.abs(d.w - r.width) > 1 || Math.abs(d.h - r.height) > 1 ? { w: r.width, h: r.height } : d)) })
    ro.observe(box.current)
    return () => ro.disconnect()
  }, [])

  // القياس
  useLayoutEffect(() => {
    if (!surah || !meas.current || !dims.w || !dims.h) { setPages([]); return }
    const el = meas.current
    const header = el.querySelector('[data-header]')
    const headerH = header ? header.offsetHeight : 0
    const tokens = Array.from(el.querySelectorAll('[data-k]')).map((t) => ({ k: t.dataset.k, top: t.offsetTop }))
    if (!tokens.length) { setPages([]); return }
    // تجميع الأسطر
    const lines = []
    for (const t of tokens) { const L = lines[lines.length - 1]; if (L && Math.abs(L.top - t.top) < 3) L.end = t.k; else lines.push({ top: t.top, start: t.k, end: t.k }) }
    const diffs = lines.slice(1).map((l, i) => l.top - lines[i].top).filter((d) => d > 0).sort((a, b) => a - b)
    const lineH = diffs.length ? diffs[Math.floor(diffs.length / 2)] : 48
    lines.forEach((l, i) => { l.h = i + 1 < lines.length ? lines[i + 1].top - l.top : lineH })
    // التوزيع
    const out = []
    let cur = null, used = 0
    for (const l of lines) {
      if (!cur || used + l.h > dims.h - 4 - (out.length === 0 ? headerH : 0)) {
        if (cur) out.push(cur)
        cur = { from: l.start, to: l.end, lines: 1 }; used = l.h
      } else { cur.to = l.end; cur.lines++; used += l.h }
    }
    if (cur) out.push(cur)
    const parse = (k) => k.split(':').map(Number)
    setPages(out.map((p) => ({ from: parse(p.from), to: parse(p.to), lines: p.lines })))
  }, [surah, dims.w, dims.h, scale, colors, basmalah, fontsTick])

  // القفز إلى آية
  const pageOf = useCallback((ayah) => Math.max(0, pages.findIndex((p) => (ayah > p.from[0] || (ayah === p.from[0])) && (ayah < p.to[0] || (ayah === p.to[0])))), [pages])
  const jumped = useRef(null)
  useEffect(() => { if (pages.length && initialAyah && jumped.current !== `${surah?.n}:${initialAyah}`) { jumped.current = `${surah?.n}:${initialAyah}`; setIndex(pageOf(initialAyah)) } }, [pages, initialAyah, surah?.n, pageOf])
  useEffect(() => { if (highlightAyah && pages.length) { const p = pages.findIndex((x) => x.from[0] <= highlightAyah && highlightAyah <= x.to[0]); if (p >= 0 && p !== index) setIndex(p) } }, [highlightAyah])
  useEffect(() => { if (index > pages.length - 1 && pages.length) setIndex(pages.length - 1) }, [pages.length])
  useEffect(() => { setIndex(0) }, [surah?.n])
  useEffect(() => { onIndex?.(index, pages) }, [index, pages])

  const renderPage = (i) => {
    const p = pages[i]; if (!p || !surah) return null
    const first = i === 0
    return (
      <div className="h-full overflow-clip">
        {first && basmalah && <p className="quran text-center text-[1.5rem] text-[var(--color-brand)] dark:text-[#9CCDB9] mb-3">{BASMALAH}</p>}
        <QuranText ayahs={surah.ayahs} scale={scale} colors={colors} flags={flags} press={press} onAyah={onAyah} levels={levels} similar={similar} hidden={hidden} hideMarkers={hideMarkers} highlightAyah={highlightAyah} active={active} onWord={onWord} range={{ from: p.from, to: p.to }} />
      </div>
    )
  }
  const mushafPage = surah && pages[index] ? surah.ayahs.find((a) => a.n === pages[index].from[0])?.p : null

  return (
    <div className={cx('absolute inset-0 flex flex-col', className)}>
      <div ref={box} className="flex-1 relative min-h-0">
        {/* طبقة القياس الخفية — بنفس العرض والخط */}
        {surah && <div ref={meas} aria-hidden className="absolute inset-x-0 top-0 invisible pointer-events-none">
          {basmalah && <p data-header className="quran text-center text-[1.5rem] mb-3">{BASMALAH}</p>}
          <QuranText ayahs={surah.ayahs} scale={scale} colors={colors} />
        </div>}
        {pages.length > 0 && surah ? <PageFlip count={pages.length} index={index} onIndex={setIndex} render={renderPage} /> : <div className="space-y-3 pt-2"><div className="skeleton h-8 rounded-lg" /><div className="skeleton h-8 rounded-lg" /><div className="skeleton h-8 rounded-lg w-2/3" /></div>}
      </div>
      {footer && pages.length > 0 && (
        <div className="shrink-0 pt-2 flex items-center justify-between text-[11px] text-[var(--color-ink-3)] tabular">
          {index === 0 && onPrevSurah ? <button onClick={onPrevSurah} className="h-8 px-2 rounded-full flex items-center gap-1 hover:bg-[var(--color-surface-2)]"><ChevronRight size={14} /> السورة السابقة</button>
            : <button onClick={() => setIndex(Math.max(0, index - 1))} disabled={index === 0} className="w-8 h-8 rounded-full grid place-items-center disabled:opacity-25 hover:bg-[var(--color-surface-2)]" aria-label="الصفحة السابقة"><ChevronRight size={16} /></button>}
          <span>صفحة {ar(index + 1)} من {ar(pages.length)}{mushafPage ? ` · مصحف ${ar(mushafPage)}` : ''}</span>
          {index >= pages.length - 1 && onNextSurah ? <button onClick={onNextSurah} className="h-8 px-2 rounded-full flex items-center gap-1 hover:bg-[var(--color-surface-2)]">السورة التالية <ChevronLeft size={14} /></button>
            : <button onClick={() => setIndex(Math.min(pages.length - 1, index + 1))} disabled={index >= pages.length - 1} className="w-8 h-8 rounded-full grid place-items-center disabled:opacity-25 hover:bg-[var(--color-surface-2)]" aria-label="الصفحة التالية"><ChevronLeft size={16} /></button>}
        </div>
      )}
    </div>
  )
}

/** تقليب بالسحب: في العربية الصفحة التالية على اليسار؛ سحب الإصبع نحو اليمين يقلّب إليها */
export function PageFlip({ count, index, onIndex, render }) {
  const ref = useRef(null)
  const [dx, setDx] = useState(0)
  const [anim, setAnim] = useState(false)
  const drag = useRef(null)
  const w = () => ref.current?.clientWidth || 1

  const settle = (target) => {
    const W = w()
    if (target === 0) { setAnim(true); setDx(0); setTimeout(() => setAnim(false), 320); return }
    setAnim(true); setDx(target > 0 ? W : -W)
    setTimeout(() => { setAnim(false); setDx(0); onIndex(index + (target > 0 ? 1 : -1)) }, 320)
  }
  const onDown = (e) => { if (anim) return; drag.current = { x: e.clientX, y: e.clientY, t: Date.now(), axis: null, id: e.pointerId }; }
  const onMove = (e) => {
    const d = drag.current; if (!d) return
    const mx = e.clientX - d.x, my = e.clientY - d.y
    if (!d.axis) { if (Math.abs(mx) < 6 && Math.abs(my) < 6) return; d.axis = Math.abs(mx) > Math.abs(my) ? 'x' : 'y'; cancelPress(); if (d.axis === 'x') try { ref.current.setPointerCapture(d.id) } catch {} }
    if (d.axis !== 'x') return
    e.preventDefault()
    // مقاومة عند الطرفين
    const canNext = index < count - 1, canPrev = index > 0
    let v = mx
    if ((v > 0 && !canNext) || (v < 0 && !canPrev)) v = v * 0.25
    setDx(v)
  }
  const onUp = (e) => {
    const d = drag.current; drag.current = null
    if (!d || d.axis !== 'x') return
    const mx = e.clientX - d.x, dt = Date.now() - d.t
    const fast = Math.abs(mx) > 30 && dt < 250
    const W = w()
    if ((mx > W * 0.22 || (fast && mx > 0)) && index < count - 1) settle(1)
    else if ((mx < -W * 0.22 || (fast && mx < 0)) && index > 0) settle(-1)
    else settle(0)
  }
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'ArrowLeft' && index < count - 1) settle(1); if (e.key === 'ArrowRight' && index > 0) settle(-1) }
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey)
  })

  const W = w()
  const t = anim ? 'transform .32s cubic-bezier(.2,.7,.2,1), opacity .32s' : 'none'
  const prog = Math.min(1, Math.abs(dx) / W)
  const layer = (i, offset) => (
    <div key={i} className="absolute inset-0 will-change-transform" style={{ transform: `translateX(${dx + offset}px)`, transition: t }}>{render(i)}</div>
  )
  return (
    <div ref={ref} className="absolute inset-0 overflow-clip select-none" style={{ touchAction: 'pan-y', perspective: '1200px' }} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
      {index + 1 < count && layer(index + 1, -W)}
      {index > 0 && layer(index - 1, W)}
      <div className="absolute inset-0 will-change-transform" style={{ transform: `translateX(${dx}px) rotateY(${(-dx / W) * 10}deg)`, transformOrigin: dx > 0 ? 'left center' : 'right center', transition: t, background: 'var(--color-surface)', boxShadow: prog ? `0 0 ${30 * prog}px rgba(14,33,27,${0.25 * prog})` : 'none' }}>
        <div className="absolute inset-0 pattern opacity-100" />
        <div className="absolute inset-0">{render(index)}</div>
        {prog > 0 && <div className="absolute inset-0 pointer-events-none" style={{ background: `linear-gradient(to ${dx > 0 ? 'left' : 'right'}, rgba(0,0,0,${0.18 * prog}), transparent 40%)` }} />}
      </div>
    </div>
  )
}
