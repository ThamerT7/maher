import { useEffect, useMemo, useRef, useState } from 'react'
import { useSpeech } from './useSpeech.js'
import { align, expectedWords, settle, tokenize } from '../lib/align.js'

/**
 * تتبع حي للتلاوة: يحاذي ما يسمعه محرك التعرّف مع كلمات الآيات المتوقعة.
 * يعيد flags لكل كلمة (ok / hard / soft)، والكلمة الحالية، وإحصاءات تُستخدم لاحقاً في التقييم.
 */
export function useLiveRecitation(ayahs, { enabled = true } = {}) {
  const speech = useSpeech()
  const expected = useMemo(() => expectedWords(ayahs || []), [ayahs])
  const tokens = useMemo(() => tokenize(speech.heard), [speech.heard])
  const raw = useMemo(() => align(expected, tokens), [expected, tokens])
  const live = useMemo(() => settle(raw), [raw])
  const startedAt = useRef(0), endedAt = useRef(0)
  const [done, setDone] = useState(false)

  useEffect(() => { if (speech.state === 'listening') { startedAt.current = Date.now(); endedAt.current = 0; setDone(false) } if (['stopped', 'error'].includes(speech.state) && !endedAt.current) endedAt.current = Date.now() }, [speech.state])
  useEffect(() => { if (raw.total && raw.pos >= raw.total && speech.state === 'listening') setDone(true) }, [raw.pos, raw.total, speech.state])

  const flags = useMemo(() => {
    const m = new Map()
    live.status.forEach((s, k) => { if (s === 'ok') m.set(expected[k].key, 'ok'); else if (s === 'near') m.set(expected[k].key, 'soft'); else if (s === 'miss') m.set(expected[k].key, 'hard') })
    return m
  }, [live, expected])
  const current = expected[Math.min(live.pos, expected.length - 1)]
  const active = speech.state === 'listening' && live.pos < expected.length ? current?.key : null
  const currentAyah = speech.state === 'listening' ? current?.ayah : null

  /** ملخص نهائي للتقييم (يُحسب على المحاذاة غير المخففة) */
  const summary = () => ({
    supported: speech.supported && enabled,
    declined: !enabled,
    error: speech.error,
    heardText: speech.heard,
    heard: raw.heard,
    total: raw.total,
    matched: raw.matched,
    near: raw.near,
    extra: raw.extra,
    coverage: raw.coverage,
    pos: raw.pos,
    missed: raw.missed.map((k) => expected[k]).map(({ ayah, i, word }) => ({ ayah, i, word, neighborsOk: raw.status[expected.findIndex((e) => e.ayah === ayah && e.i === i) - 1] === 'ok' && raw.status[expected.findIndex((e) => e.ayah === ayah && e.i === i) + 1] === 'ok' })),
    nearWords: raw.status.map((s, k) => (s === 'near' ? { ayah: expected[k].ayah, i: expected[k].i, word: expected[k].word, sim: raw.sims[k], heardAs: raw.heardAs[k], confusion: raw.confusions[k] } : null)).filter(Boolean),
    durationMs: (endedAt.current || Date.now()) - (startedAt.current || Date.now()),
  })

  return { speech, expected, live, flags, active, currentAyah, done, tokens, summary }
}
