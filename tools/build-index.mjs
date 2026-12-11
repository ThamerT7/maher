// يبني فهرساً نصياً معيارياً لكل الآيات (للبحث الصوتي/النصي) وقوائم المتشابهات لكل سورة — من نص المصحف المعتمد فقط.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
const norm = (s) => (s || '').normalize('NFC').replace(/[ً-ٰٟۖ-ۭؐ-ؚـ﻿]/g, '').replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim()
const asr = (w) => norm(w).replace(/[^ء-ي]/g, '').replace(/ة$/, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ء/g, '')
const surahs = JSON.parse(readFileSync('public/data/surahs.json', 'utf8'))
const all = [] // {s,a,words:[], name}
for (let n = 1; n <= 114; n++) {
  const d = JSON.parse(readFileSync(`public/data/quran/${n}.json`, 'utf8'))
  for (const a of d.ayahs) all.push({ s: n, a: a.n, g: a.g, words: a.t.split(/\s+/).map(asr).filter(Boolean), raw: a.t })
}
// 1) الفهرس: [s, a, "normalized words joined"]
writeFileSync('public/data/index.json', JSON.stringify(all.map((x) => [x.s, x.a, x.words.join(' ')])))
console.log('index ayahs', all.length)

// 2) المتشابهات: عبارات من ٤ كلمات فأكثر تتكرر في آيات أخرى
const K = 4
const gram = new Map()
all.forEach((x, idx) => { for (let i = 0; i + K <= x.words.length; i++) { const g = x.words.slice(i, i + K).join(' '); let l = gram.get(g); if (!l) gram.set(g, (l = [])); l.push([idx, i]) } })
const bySurah = {}
let total = 0
all.forEach((x, idx) => {
  const found = new Map() // phrase -> Set of "s:a"
  for (let i = 0; i + K <= x.words.length; i++) {
    const g = x.words.slice(i, i + K).join(' ')
    const occ = gram.get(g)
    if (!occ || occ.length < 2) continue
    for (const [j, p] of occ) {
      if (j === idx) continue
      // مدّ التطابق يميناً
      let len = K
      while (i + len < x.words.length && p + len < all[j].words.length && x.words[i + len] === all[j].words[p + len]) len++
      // تجاهل إن كان جزءاً من تطابق أطول يبدأ قبله
      if (i > 0 && p > 0 && x.words[i - 1] === all[j].words[p - 1]) continue
      const phrase = x.raw.split(/\s+/).filter((w) => asr(w)).slice(i, i + len).join(' ')
      const key = `${i}:${len}`
      let e = found.get(key); if (!e) found.set(key, (e = { i, len, phrase, places: new Set() }))
      e.places.add(`${all[j].s}:${all[j].a}`)
    }
  }
  // إزالة العبارات المحتواة في عبارة أطول بنفس الأماكن تقريباً
  const list = [...found.values()].sort((a, b) => b.len - a.len)
  const kept = []
  for (const e of list) { if (kept.some((k) => e.i >= k.i && e.i + e.len <= k.i + k.len && [...e.places].every((p) => k.places.has(p)))) continue; kept.push(e) }
  if (kept.length) {
    (bySurah[x.s] ||= {})[x.a] = kept.slice(0, 6).map((e) => ({ i: e.i, len: e.len, phrase: e.phrase, places: [...e.places].slice(0, 12).map((p) => p.split(':').map(Number)), count: e.places.size }))
    total += kept.length
  }
})
mkdirSync('public/data/similar', { recursive: true })
for (let n = 1; n <= 114; n++) writeFileSync(`public/data/similar/${n}.json`, JSON.stringify(bySurah[n] || {}))
console.log('similar phrases', total)
