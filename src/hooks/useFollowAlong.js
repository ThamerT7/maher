import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSpeech } from './useSpeech.js'
import { align, expectedWords, settle, tokenize } from '../lib/align.js'

/**
 * متابعة تلاوة داخل سورة كاملة (قد تطول): نحاذي ضمن نافذة من الكلمات ونزحفها مع تقدّم القارئ.
 * يبدأ من آية معيّنة، ويحفظ حالة الكلمات التي خرجت من النافذة.
 */
export function useFollowAlong(surah, { windowWords = 320 } = {}) {
  const speech = useSpeech()
  const [anchor, setAnchor] = useState({ ayahIdx: 0, tokenOffset: 0 })
  const [frozen, setFrozen] = useState(() => new Map())
  const [startKey, setStartKey] = useState(null)
  const startedAt = useRef(0)
  const requested = useRef(new Set()) // آيات طُلب فحص حركاتها

  const [expected, truncated] = useMemo(() => { if (!surah) return [[], false]; const full = expectedWords(surah.ayahs.slice(anchor.ayahIdx)); return [full.slice(0, windowWords), full.length > windowWords] }, [surah, anchor.ayahIdx, windowWords])
  const allTokens = useMemo(() => tokenize(speech.heard), [speech.heard])
  const tokens = useMemo(() => allTokens.slice(anchor.tokenOffset), [allTokens, anchor.tokenOffset])
  const raw = useMemo(() => align(expected, tokens), [expected, tokens])
  const live = useMemo(() => settle(raw), [raw])

  // فحص الحركات (تقديري): لكل آية اكتملت قراءتها كلّها بلا كلمة ناقصة نرسل مقطعها الزمني إلى الخادم
  useEffect(() => {
    if (!surah || !speech.check || !speech.tashkeel || speech.state !== 'listening' && speech.state !== 'stopped') return
    const words = speech.words ? speech.words() : []
    let q = 0
    while (q < expected.length) {
      const ayahN = expected[q].ayah
      let end = q; while (end < expected.length && expected[end].ayah === ayahN) end++
      if (end >= raw.pos || requested.current.has(ayahN)) { q = end; continue }
      let t0 = Infinity, t1 = -Infinity, ok = true
      for (let k = q; k < end; k++) {
        const st = raw.status[k], hi = raw.heardIdx[k]
        if (st !== 'ok' && st !== 'near') { ok = false; break }
        const w = hi != null ? words[hi + anchor.tokenOffset] : null
        if (!w) { ok = false; break }
        t0 = Math.min(t0, w.s); t1 = Math.max(t1, w.e)
      }
      if (ok && isFinite(t0)) {
        const g = surah.ayahs.find((a) => a.n === ayahN)?.g
        if (g && speech.check(g, t0, t1)) requested.current.add(ayahN)
      }
      q = end
    }
  }, [raw, speech.state])

  // زحف النافذة
  useEffect(() => {
    if (!surah || raw.pos < windowWords - 80) return
    const cut = Math.max(0, raw.pos - 30)
    let k = cut; while (k > 0 && expected[k].i !== 0) k--
    if (k === 0) return
    const ayahN = expected[k].ayah
    const ayahIdx = surah.ayahs.findIndex((a) => a.n === ayahN)
    let firstHeard = null; for (let q = k; q < expected.length; q++) if (raw.heardIdx[q] != null) { firstHeard = raw.heardIdx[q]; break }
    if (firstHeard == null) return
    setFrozen((f) => { const m = new Map(f); for (let q = 0; q < k; q++) m.set(expected[q].key, raw.status[q]); return m })
    setAnchor((a) => ({ ayahIdx, tokenOffset: a.tokenOffset + firstHeard }))
  }, [raw.pos])

  /** ملاحظات الحركات: مفتاح الكلمة (آية:موضع) → قائمة ملاحظات */
  const harakaNotes = useMemo(() => {
    const m = new Map()
    if (!surah || !speech.checks) return m
    for (const [g, r] of speech.checks) { const ay = surah.ayahs.find((a) => a.g === g); if (!ay || !r.notes) continue; for (const nt of r.notes) { const k = `${ay.n}:${nt.w}`; m.set(k, (m.get(k) || []).concat(nt)) } }
    return m
  }, [surah, speech.checks])
  const harakaStats = useMemo(() => {
    let checked = 0, notes = 0, errors = 0
    if (speech.checks) for (const r of speech.checks.values()) { if (r.error) errors++; else { checked++; notes += r.notes.length } }
    return { requested: requested.current.size, checked, notes, errors, pending: Math.max(0, requested.current.size - checked - errors), supported: !!speech.tashkeel }
  }, [speech.checks, speech.tashkeel, raw])

  const flags = useMemo(() => {
    const m = new Map()
    for (const [k, st] of frozen) m.set(k, st === 'ok' ? 'ok' : st === 'near' ? 'soft' : 'hard')
    live.status.forEach((st, q) => { if (st === 'ok') m.set(expected[q].key, 'ok'); else if (st === 'near') m.set(expected[q].key, 'soft'); else if (st === 'miss') m.set(expected[q].key, 'hard') })
    for (const k of harakaNotes.keys()) if (m.get(k) === 'ok') m.set(k, 'haraka')
    return m
  }, [frozen, live, expected, harakaNotes])
  const listening = speech.state === 'listening'
  const cur = expected[Math.min(live.pos, expected.length - 1)]
  const active = listening && live.pos < expected.length ? cur?.key : null
  const currentAyah = listening ? cur?.ayah : null
  const reachedEnd = expected.length > 0 && !truncated && raw.pos >= expected.length

  const start = useCallback((ayahIdx = 0) => {
    setFrozen(new Map()); setAnchor({ ayahIdx, tokenOffset: 0 }); setStartKey(`${surah?.n}:${surah?.ayahs[ayahIdx]?.n}`); startedAt.current = Date.now(); requested.current = new Set()
    return speech.start()
  }, [surah, speech.start])
  const stop = useCallback(() => speech.stop(), [speech.stop])

  const stats = useMemo(() => {
    let ok = 0, near = 0, miss = 0
    for (const v of frozen.values()) { if (v === 'ok') ok++; else if (v === 'near') near++; else if (v === 'miss') miss++ }
    return { ok: ok + raw.matched, near: near + raw.near, miss: miss + raw.missed.length, extra: raw.extra, heard: allTokens.length }
  }, [frozen, raw, allTokens.length])

  /** مفاتيح الكلمات بحسب حالتها النهائية (للتسجيل في سجل الحفظ) */
  const summary = useCallback(() => {
    const okKeys = [], missedKeys = []
    for (const [k, v] of frozen) (v === 'ok' || v === 'near' ? okKeys : missedKeys).push(k)
    raw.status.forEach((st, q) => { if (st === 'ok' || st === 'near') okKeys.push(expected[q].key); else if (st === 'miss') missedKeys.push(expected[q].key) })
    const lastRead = [...okKeys, ...missedKeys].map((k) => k.split(':').map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1]).pop()
    return { okKeys, missedKeys, extra: raw.extra, heard: allTokens.length, durationMs: startedAt.current ? Date.now() - startedAt.current : 0, from: startKey, toAyah: lastRead?.[0] || null }
  }, [frozen, raw, expected, allTokens.length, startKey])

  return { speech, listening, flags, active, currentAyah, stats, reachedEnd, start, stop, summary, pos: live.pos, expected, tokens: allTokens, harakaNotes, harakaStats }
}
