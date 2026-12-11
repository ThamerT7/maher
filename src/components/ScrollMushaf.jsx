import React, { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import QuranText from './QuranText.jsx'
import { cx } from '../lib/format.js'

export const BASMALAH = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ'

const USER_HOLD = 2500 // بعد تمرير يدوي لا نحرّك الصفحة تلقائياً لهذه المدة
const AUTO_GAP = 250 // أقل فاصل بين تمريرين تلقائيين
const BAND = [0.16, 0.62] // ما دامت الكلمة الحية ضمن هذا النطاق من الشاشة لا نحرّكها
const TARGET = 0.38 // وإلا نضعها عند هذا الارتفاع

/**
 * مصحف متصل: السورة كاملة في صفحة واحدة طويلة تُمرَّر عمودياً.
 * يبلّغ عن أول آية ظاهرة في أعلى الشاشة، ويمرّر تلقائياً خلف الكلمة الحية أثناء التلاوة أو الاستماع.
 */
export default function ScrollMushaf({ surah, title, sub, scale = 1, colors, flags, levels, similar, hidden, hideMarkers, highlightAyah, active, onWord, onAyah, press, basmalah, initialAyah, onTopAyah, onUserScroll, onNextSurah, onPrevSurah, className }) {
  const box = useRef(null)
  const lastUser = useRef(0)
  const lastAuto = useRef(0)
  const raf = useRef(0)
  const topRef = useRef(onTopAyah); topRef.current = onTopAyah
  const userRef = useRef(onUserScroll); userRef.current = onUserScroll

  // أول آية ظاهرة: بحث ثنائي على الكلمات (مرتبة بترتيب القراءة فمواضعها الرأسية غير متناقصة)
  const topAyah = useCallback(() => {
    const el = box.current; if (!el) return null
    const nodes = el.querySelectorAll('[data-k]')
    if (!nodes.length) return null
    const y = el.scrollTop + 6
    let lo = 0, hi = nodes.length - 1
    while (lo < hi) { const mid = (lo + hi) >> 1; const nd = nodes[mid]; if (nd.offsetTop + nd.offsetHeight <= y) lo = mid + 1; else hi = mid }
    return Number(nodes[lo].dataset.k.split(':')[0])
  }, [])
  const report = useCallback(() => {
    if (raf.current) return
    raf.current = requestAnimationFrame(() => { raf.current = 0; const a = topAyah(); if (a != null) topRef.current?.(a) })
  }, [topAyah])
  const user = useCallback(() => { lastUser.current = Date.now(); userRef.current?.() }, [])

  const scrollToKey = useCallback((key, smooth = true, frac = TARGET) => {
    const el = box.current; if (!el) return false
    const nd = el.querySelector(`[data-k="${key}"]`); if (!nd) return false
    const H = el.clientHeight
    const rel = nd.offsetTop - el.scrollTop
    if (smooth && rel > H * BAND[0] && rel + nd.offsetHeight < H * BAND[1]) return true
    el.scrollTo({ top: Math.max(0, nd.offsetTop - H * frac), behavior: smooth ? 'smooth' : 'auto' })
    return true
  }, [])

  // التمرير التلقائي خلف الكلمة الحية / الآية المسموعة
  useEffect(() => {
    const key = active || (highlightAyah ? `${highlightAyah}:0` : null)
    if (!key) return
    const go = () => { lastAuto.current = Date.now(); if (Date.now() - lastUser.current < USER_HOLD) return; scrollToKey(key) }
    const wait = AUTO_GAP - (Date.now() - lastAuto.current)
    if (wait > 0) { const t = setTimeout(go, wait); return () => clearTimeout(t) }
    go()
  }, [active, highlightAyah, scrollToKey])

  // البداية: إلى الآية المطلوبة أو أعلى السورة، ثم إعادة الضبط بعد تحميل الخط
  useLayoutEffect(() => {
    const el = box.current; if (!el || !surah) return
    lastUser.current = 0
    if (initialAyah) scrollToKey(`${initialAyah}:0`, false, 0.1); else el.scrollTop = 0
    let alive = true
    document.fonts?.ready.then(() => { if (alive && initialAyah && Date.now() - lastUser.current > USER_HOLD) scrollToKey(`${initialAyah}:0`, false, 0.1); report() })
    report()
    return () => { alive = false }
  }, [surah?.n, initialAyah, scale])

  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  return (
    <div ref={box} onScroll={report} onTouchMove={user} onWheel={user} dir="rtl" className={cx('absolute inset-0 overflow-y-auto no-scrollbar overscroll-contain', className)} style={{ WebkitOverflowScrolling: 'touch' }}>
      <div className="px-5" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 58px)', paddingBottom: 'calc(env(safe-area-inset-bottom) + 176px)' }}>
        {title && (
          <header className="text-center mb-5 select-none">
            <div className="inline-flex items-center gap-3 text-[var(--color-gold-600)]">
              <span className="h-px w-14 bg-gradient-to-l from-current to-transparent" />
              <span className="quran text-[1.5rem] leading-none text-[var(--color-brand)] dark:text-[#9CCDB9]">{title}</span>
              <span className="h-px w-14 bg-gradient-to-r from-current to-transparent" />
            </div>
            {sub && <p className="text-[10.5px] text-[var(--color-ink-3)] mt-2 tabular">{sub}</p>}
          </header>
        )}
        {surah && basmalah && <p className="quran text-center text-[1.5rem] text-[var(--color-brand)] dark:text-[#9CCDB9] mb-3">{BASMALAH}</p>}
        {surah ? (
          <QuranText ayahs={surah.ayahs} scale={scale} colors={colors} flags={flags} press={press} onAyah={onAyah} levels={levels} similar={similar} hidden={hidden} hideMarkers={hideMarkers} highlightAyah={highlightAyah} active={active} onWord={onWord} />
        ) : (
          <div className="space-y-4 pt-2"><div className="skeleton h-8 rounded-lg" /><div className="skeleton h-8 rounded-lg" /><div className="skeleton h-8 rounded-lg w-2/3" /></div>
        )}
        {surah && (
          <div className="mt-12 flex items-center justify-between text-[11.5px] text-[var(--color-ink-3)]">
            {onPrevSurah ? <button onClick={onPrevSurah} className="h-9 px-3 rounded-full flex items-center gap-1 hover:bg-[var(--color-surface-2)]"><ChevronRight size={14} /> السورة السابقة</button> : <span />}
            {onNextSurah ? <button onClick={onNextSurah} className="h-9 px-3 rounded-full flex items-center gap-1 hover:bg-[var(--color-surface-2)]">السورة التالية <ChevronLeft size={14} /></button> : <span />}
          </div>
        )}
      </div>
    </div>
  )
}
