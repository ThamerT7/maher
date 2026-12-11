// طبقة الوصول إلى نص المصحف المعتمد والصوت الموثّق.
// المصدر: نص حفص العثماني (Tanzil) عبر api.alquran.cloud — ملفات ثابتة في public/data.
// واجهات التكامل (QuranSource / AudioSource) مُعدّة للاستبدال بمزود معتمد رسمياً.

const cache = new Map()
let surahMeta = null

export const norm = (s) =>
  (s || '')
    .normalize('NFC')
    .replace(/[ً-ٰٟۖ-ۭؐ-ؚـ﻿]/g, '')
    .replace(/[ٱأإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()

export async function loadSurahList() {
  if (surahMeta) return surahMeta
  const r = await fetch(`${import.meta.env.BASE_URL}data/surahs.json`)
  surahMeta = await r.json()
  return surahMeta
}
export function surahListSync() { return surahMeta || [] }

export async function loadSurah(n) {
  n = Number(n)
  if (cache.has(n)) return cache.get(n)
  const p = fetch(`${import.meta.env.BASE_URL}data/quran/${n}.json`).then((r) => r.json())
  cache.set(n, p)
  return p
}

export async function loadAyah(ref) {
  const [s, a] = String(ref).split(':').map(Number)
  const surah = await loadSurah(s)
  return { surah, ayah: surah.ayahs.find((x) => x.n === a) }
}

/** يحدد موضع كلمة/عبارة داخل آية بالمقارنة المعيارية. يعيد {i, span} أو null */
export function locate(ayahText, phrase) {
  const words = ayahText.split(/\s+/)
  const target = norm(phrase).split(' ')
  for (let i = 0; i <= words.length - target.length; i++) {
    let ok = true
    for (let k = 0; k < target.length; k++) if (norm(words[i + k]) !== target[k]) { ok = false; break }
    if (ok) return { i, span: target.length }
  }
  return null
}

export const splitWords = (t) => t.split(/\s+/).filter(Boolean)

// ---- الصوت ----
export const AUDIO_CDN = 'https://cdn.islamic.network/quran/audio/128'
export const ayahAudioUrl = (reciter, globalAyah) => `${AUDIO_CDN}/${reciter}/${globalAyah}.mp3`
/** صوت كلمة بكلمة (Quran.com WBW) — تسجيل موثق لكل كلمة */
export const wordAudioUrl = (s, a, i) => `https://audio.qurancdn.com/wbw/${String(s).padStart(3, '0')}_${String(a).padStart(3, '0')}_${String(i + 1).padStart(3, '0')}.mp3`

let current = null
export function play(url, { rate = 1, onEnd } = {}) {
  stop()
  const a = new Audio(url)
  a.playbackRate = rate
  a.preservesPitch = true
  current = a
  a.onended = () => { if (current === a) current = null; onEnd && onEnd() }
  a.onerror = () => { if (current === a) current = null; onEnd && onEnd(new Error('audio')) }
  a.play().catch(() => onEnd && onEnd(new Error('blocked')))
  return a
}
export function stop() { if (current) { current.pause(); current.src = ''; current = null } }

// تلوين تجويدي مبسّط (تمثيلي) — قواعد سطحية لأغراض العرض فقط، ليست تحليلاً معتمداً.
export function tajweedSpans(word) {
  const out = []
  const chars = Array.from(word)
  for (let k = 0; k < chars.length; k++) {
    const c = chars[k]
    const next = chars[k + 1]
    let cls = null
    if ((c === 'ن' || c === 'م') && next === 'ّ') cls = 'ghunna'
    else if ('قطبجد'.includes(c) && next === 'ْ') cls = 'qalqala'
    else if (c === 'ٓ') cls = 'madd6'
    else if ((c === 'ا' || c === 'ٰ' || c === 'و' || c === 'ي') && (next === undefined || !/[ً-ْ]/.test(next)) && k > 0) cls = 'madd2'
    out.push({ c, cls })
  }
  return out
}
