import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { PageFlip } from './PagedMushaf.jsx'
import { loadPage, loadFont, preloadPage, fontName, TOTAL_PAGES } from '../lib/pages.js'
import { splitWords } from '../lib/quran.js'
import { surahListSync } from '../lib/quran.js'
import { ar, cx } from '../lib/format.js'
import { longPress } from '../lib/longPress.js'

const BASMALAH = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ'
/** نص الكلمة من بيانات Tanzil عندما يتعذّر خط الصفحة (احتياط فقط؛ المصحف نفسه لا يتغيّر) */
function fallbackText(data, w) {
  const [s, a, i, g, span] = w
  const ay = data.texts[s]?.ayahs.find((x) => x.n === a)
  const words = ay ? splitWords(ay.t) : []
  return i >= words.length ? `\u06DD${ar(a)}` : words.slice(i, i + (span || 1)).join(' ')
}

/**
 * مصحف المدينة الحقيقي: 604 صفحة تُقلَّب بالسحب، كل صفحة 15 سطراً بخط صفحتها (QCF v2).
 * الكلمات عناصر مستقلة بمفاتيح "آية:فهرس" للسورة الحالية فقط (surahN) حتى تعمل المتابعة والتسميع وسجل الحفظ كما هي.
 */
export default function MadaniMushaf({ page, onPage, surahN, flags, levels, similar, hidden, hideMarkers, highlightAyah, active, onWord, onAyah, onOtherSurah, onPageData }) {
  const index = Math.min(TOTAL_PAGES, Math.max(1, page || 1)) - 1
  useEffect(() => { preloadPage(page - 1); preloadPage(page + 2) }, [page])
  const render = (i) => <MushafPage p={i + 1} surahN={surahN} flags={flags} levels={levels} similar={similar} hidden={hidden} hideMarkers={hideMarkers} highlightAyah={highlightAyah} active={active} onWord={onWord} onAyah={onAyah} onOtherSurah={onOtherSurah} onData={i + 1 === page ? onPageData : undefined} />
  return <PageFlip count={TOTAL_PAGES} index={index} onIndex={(k) => onPage(k + 1)} render={render} />
}

function usePageData(p) {
  const [state, setState] = useState(null)
  useEffect(() => {
    let ok = true
    setState(null)
    Promise.all([loadPage(p), loadFont(p).then(() => true, () => false)]).then(([d, fontOk]) => ok && setState({ ...d, fontOk })).catch(() => ok && setState({ error: true }))
    return () => { ok = false }
  }, [p])
  return state
}

export function MushafPage({ p, surahN, flags, levels, similar, hidden, hideMarkers, highlightAyah, active, onWord, onAyah, onOtherSurah, onData }) {
  const data = usePageData(p)
  const box = useRef(null)
  const [fit, setFit] = useState({ size: 0, rows: 15 })
  useEffect(() => { if (data && !data.error && onData) onData(data) }, [data, onData])
  const names = surahListSync()
  const rows = data && !data.error ? Math.max(data.lines.at(-1)?.n || 15, data.p <= 2 ? 8 : 15) : 15

  // حجم الخط: السطر الأعرض يملأ عرض الصفحة بالضبط، دون أن يتجاوز ارتفاع السطر
  useLayoutEffect(() => {
    if (!data || data.error || !box.current) return
    const el = box.current
    const measure = () => {
      // صفحتا الفاتحة وأول البقرة تُرسمان في إطار أضيق بالوسط (هوامش ٩٪ من كل جهة) وبارتفاع أسطر الصفحة العادية
      const narrow = data.p <= 2
      const W = el.clientWidth * (narrow ? 0.82 : 1), H = el.clientHeight
      if (!W || !H) return
      const rowH = narrow ? H / 15 : H / rows
      const probe = document.createElement('div')
      probe.style.cssText = `position:absolute;visibility:hidden;white-space:nowrap;font-family:${data.fontOk ? fontName(data.p) : 'var(--font-quran)'};font-size:100px;direction:rtl`
      el.appendChild(probe)
      let max = 0
      for (const L of data.lines) if (L.t === 'words') { probe.textContent = data.fontOk ? L.w.map((w) => w[3]).join('') : L.w.map((w) => fallbackText(data, w)).join(' '); max = Math.max(max, probe.scrollWidth) }
      el.removeChild(probe)
      const byWidth = max ? (W * 0.985 * 100) / max : rowH * 0.7
      const byHeight = rowH * 0.74
      setFit({ size: Math.min(byWidth, byHeight), rows })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [data, rows])

  const meta = (s) => names.find((x) => x.n === s)
  const sName = data && !data.error ? (meta(data.from[0])?.name || '') : ''
  const juz = data && !data.error ? data.j : null
  const hizb = data && !data.error ? data.h : null
  const centered = data && !data.error && data.p <= 2
  // الآيات التي اكتملت كلماتها (أثناء الاستماع فقط) لتومض علاماتها
  const doneAyahs = useMemo(() => {
    const done = new Set()
    if (!active || !flags?.size || !data || data.error) return done
    const seen = new Map()
    for (const L of data.lines) if (L.t === 'words') for (const [s, a] of L.w) {
      if (s !== surahN || seen.has(a)) continue
      const ay = data.texts[s]?.ayahs.find((x) => x.n === a); if (!ay) { seen.set(a, false); continue }
      const words = splitWords(ay.t)
      const ok = words.every((_, i) => { const f = flags.get(`${a}:${i}`); return f === 'ok' || f === 'haraka' })
      seen.set(a, ok); if (ok) done.add(a)
    }
    return done
  }, [active, flags, data, surahN])

  return (
    <div className="absolute inset-0 flex flex-col select-none" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 8px)', paddingBottom: 'calc(env(safe-area-inset-bottom) + 10px)' }}>
      {/* رأس الصفحة كما في المصحف المطبوع: الجزء والحزب يميناً، السورة يساراً */}
      <div className="mx-4 h-9 shrink-0 flex items-center justify-between px-3 text-[11.5px] text-[var(--color-ink-2)] tabular mushaf-band">
        <span className="quran text-[15px] leading-none">{juz ? `الجزء ${ar(juz)}` : ''}{hizb ? <span className="text-[10px] font-sans text-[var(--color-ink-3)] ms-2">الحزب {ar(hizb)}</span> : null}</span>
        <span className="quran text-[15px] leading-none">{sName ? `سُورَةُ ${sName}` : ''}</span>
      </div>
      <div ref={box} className="relative flex-1 min-h-0 mx-4 mt-1" style={{ fontFamily: data && !data.error ? (data.fontOk ? fontName(data.p) : 'var(--font-quran)') : undefined, fontSize: fit.size ? `${fit.size}px` : undefined }}>
        {!data ? <div className="absolute inset-0 grid gap-3 content-center px-2">{Array.from({ length: 10 }, (_, i) => <div key={i} className="skeleton h-5 rounded" />)}</div>
          : data.error ? <p className="text-center text-sm text-[var(--color-ink-3)] mt-10">تعذّر تحميل الصفحة</p>
          : (
            <div className={cx('absolute inset-x-0', centered ? 'top-1/2 -translate-y-1/2 mx-[9%]' : 'inset-y-0')} style={{ display: 'grid', gridTemplateRows: `repeat(${rows}, 1fr)`, height: centered ? `${(rows / 15) * 100}%` : undefined }} dir="rtl">
              {Array.from({ length: rows }, (_, k) => {
                const L = data.lines.find((l) => l.n === k + 1)
                if (!L) return <div key={k} />
                if (L.t === 'surah') return <div key={k} className="surah-band flex items-center justify-center"><span className="quran text-[.62em] leading-none text-[var(--color-brand)] dark:text-[#9CCDB9]">سُورَةُ {meta(L.s)?.name || ''}</span></div>
                if (L.t === 'basmalah') return <div key={k} className="flex items-center justify-center"><span className="quran text-[.66em] leading-none">{BASMALAH}</span></div>
                return (
                  <div key={k} className={cx('flex items-center justify-between leading-none', !data.fontOk && 'gap-[.25em]')}>
                    {L.w.map((w, wi) => {
                      const [s, a, i, g, span] = w
                      const mine = s === surahN
                      const ay = data.texts[s]?.ayahs.find((x) => x.n === a)
                      const words = ay ? splitWords(ay.t) : []
                      const isEnd = i >= words.length
                      if (isEnd) return <span key={wi} className={cx('mushaf-end', mine && hideMarkers && 'hidden-marker', mine && doneAyahs.has(a) && 'ayah-flash')} data-k={mine ? `${a}:${i}` : undefined} {...(ay ? longPress(() => (mine ? onAyah?.(ay) : onOtherSurah?.(s, a))) : {})}>{data.fontOk ? g : `\u06DD${ar(a)}`}</span>
                      const key = `${a}:${i}`
                      const keys = span > 1 ? Array.from({ length: span }, (_, q) => `${a}:${i + q}`) : [key]
                      const flag = mine ? keys.map((x) => flags?.get?.(x)).find(Boolean) : null
                      const lvl = mine ? keys.map((x) => levels?.get?.(x)).find(Boolean) : null
                      const hid = mine && hidden ? keys.every((x) => hidden(x, flags?.get?.(x))) : false
                      const act = mine && active && keys.includes(active)
                      const text = words.slice(i, i + (span || 1)).join(' ')
                      return (
                        <span key={wi} data-k={mine ? key : undefined} role="button"
                          {...longPress(() => (mine ? onWord?.({ ayah: ay, i, word: text }) : onOtherSurah?.(s, a)))}
                          className={cx('quran-word mushaf-word', act && 'active', flag === 'hard' && 'flag', flag === 'soft' && 'flag-soft', flag === 'haraka' && 'done flag-haraka', flag === 'ok' && 'done', hid && 'hidden-word', mine && hidden && !hid && 'reveal', lvl && `lvl-${lvl}`, mine && similar?.has?.(key) && 'similar', mine && highlightAyah === a && 'ayah-lit')}
                        >{data.fontOk ? g : text}</span>
                      )
                    })}
                  </div>
                )
              })}
            </div>
          )}
      </div>
      <div className="h-7 shrink-0 flex items-center justify-center text-[12px] text-[var(--color-ink-3)] tabular">{data && !data.error ? ar(data.p) : ''}</div>
    </div>
  )
}
