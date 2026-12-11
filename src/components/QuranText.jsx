import React from 'react'
import { splitWords, tajweedSpans } from '../lib/quran.js'
import { ar, cx } from '../lib/format.js'
import { longPress } from '../lib/longPress.js'

const TJ = { ghunna: '#3F7A64', qalqala: '#B4655B', madd2: '#C98D3C', madd6: '#8E4A41' }

/** نص قرآني تفاعلي على مستوى الكلمة. flags: Map<"ayah:i", 'hard'|'soft'|'ok'> */
/** range: {from:[ayah,i], to:[ayah,i]} يحدّ ما يُعرض من الكلمات (i = عدد الكلمات يعني علامة نهاية الآية) */
const cmp = (a, b) => (a[0] - b[0]) || (a[1] - b[1])
const inRange = (range, ayah, i) => !range || (cmp([ayah, i], range.from) >= 0 && cmp([ayah, i], range.to) <= 0)

export default function QuranText({ ayahs, onWord, active, flags, colors, scale = 1, showNumbers = true, highlightAyah, className, range, hidden, levels, similar, hideMarkers, press = 'tap', onAyah }) {
  return (
    <p className={cx('quran text-justify', hidden && 'lined', className)} style={{ fontSize: `${1.65 * scale}rem` }} dir="rtl">
      {ayahs.map((a) => {
        const words = splitWords(a.t)
        if (range && (cmp([a.n, words.length], range.from) < 0 || cmp([a.n, 0], range.to) > 0)) return null
        return (
        <span key={a.n} className={cx('transition-colors rounded-lg', highlightAyah === a.n && 'bg-[color-mix(in_oklab,var(--color-gold)_18%,transparent)]')}>
          {words.map((w, i) => {
            if (!inRange(range, a.n, i)) return null
            const key = `${a.n}:${i}`
            const flag = flags?.get?.(key)
            const lvl = levels?.get?.(key)
            const hid = hidden ? hidden(key, flag) : false
            return (
              <React.Fragment key={key}>
                <span
                  data-k={key}
                  role={onWord ? 'button' : undefined}
                  {...(onWord ? (press === 'long' ? longPress(() => onWord({ ayah: a, i, word: w })) : { onClick: () => onWord({ ayah: a, i, word: w }) }) : {})}
                  className={cx('quran-word', onWord && 'cursor-pointer', active === key && 'active', flag === 'hard' && 'flag', flag === 'soft' && 'flag-soft', flag === 'haraka' && 'done flag-haraka', flag === 'ok' && 'done', hid && 'hidden-word', hidden && !hid && 'reveal', lvl && `lvl-${lvl}`, similar?.has?.(key) && 'similar')}
                >
                  {colors ? tajweedSpans(w).map((s, k) => <span key={k} style={s.cls ? { color: TJ[s.cls] } : undefined}>{s.c}</span>) : w}
                </span>{' '}
              </React.Fragment>
            )
          })}
          {showNumbers && inRange(range, a.n, words.length) && <span className={cx('ayah-end', hideMarkers && 'hidden-marker')} data-k={`${a.n}:${words.length}`} {...(onAyah ? longPress(() => onAyah(a)) : {})}>{ar(a.n)}</span>}{' '}
        </span>
      )})}
    </p>
  )
}

export const TajweedLegend = () => (
  <div className="flex flex-wrap gap-3 text-[11px] text-[var(--color-ink-2)]">
    {[['غنة', TJ.ghunna], ['قلقلة', TJ.qalqala], ['مد طبيعي', TJ.madd2], ['مد لازم/متصل', TJ.madd6]].map(([l, c]) => (
      <span key={l} className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full" style={{ background: c }} />{l}</span>
    ))}
    <span className="demo-tag">تلوين تمثيلي</span>
  </div>
)
