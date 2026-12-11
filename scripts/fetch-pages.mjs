// يجلب تخطيط صفحات مصحف المدينة (604 صفحة × 15 سطراً) من Quran.com API v4 (نص عثماني من Tanzil + رموز خط مجمع الملك فهد QCF v2)
// ويربط كل كلمة بفهرس الكلمة في بياناتنا (public/data/quran/{s}.json). لا يولّد نصاً قرآنياً: يقرأ بيانات موثّقة فقط.
import fs from 'node:fs/promises'
const OUT = new URL('../public/data/pages/', import.meta.url)
const Q = new URL('../public/data/quran/', import.meta.url)
const norm = (s) => s.normalize('NFC').replace(/[ً-ْٰٓ-ٟۖ-ۭؐ-ؚـ﻿]/g, '').replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/[^ء-ي]/g, '').replace(/ء/g, '')
const surahs = {}
const getSurah = async (n) => surahs[n] || (surahs[n] = JSON.parse(await fs.readFile(new URL(`${n}.json`, Q), 'utf8')))
let mismatches = 0, fixed = 0, bad = []
async function page(p) {
  const r = await fetch(`https://api.quran.com/api/v4/verses/by_page/${p}?words=true&word_fields=code_v2,line_number,text_uthmani,char_type_name&per_page=50`)
  if (!r.ok) throw new Error(`page ${p}: ${r.status}`)
  const { verses } = await r.json()
  const lines = new Map()
  const add = (n, w) => { if (!lines.has(n)) lines.set(n, { n, t: 'words', w: [] }); lines.get(n).w.push(w) }
  for (const v of verses) {
    const [s, a] = v.verse_key.split(':').map(Number)
    const sur = await getSurah(s)
    const ay = sur.ayahs.find((x) => x.n === a)
    const ours = ay.t.split(/\s+/).filter(Boolean)
    const qw = v.words.filter((w) => w.char_type_name === 'word')
    // ربط فهارس الكلمات
    let map
    if (qw.length === ours.length) map = qw.map((_, i) => [i, 1])
    else {
      mismatches++
      map = []; let j = 0
      for (let k = 0; k < qw.length; k++) {
        while (j < ours.length && !norm(ours[j])) j++ // علامات الوقف المنفصلة في نص Tanzil
        const nq = norm(qw[k].text_uthmani)
        let span = 1, acc = norm(ours[j] || '')
        while (acc !== nq && j + span < ours.length && nq.startsWith(acc) && span < 4) { acc += norm(ours[j + span]); span++ }
        if (acc !== nq) { bad.push(`${v.verse_key}: q="${qw[k].text_uthmani}" ours="${ours[j]}"`); span = 1 }
        map.push([j, span]); j += span
      }
      while (j < ours.length && !norm(ours[j])) j++
      if (j === ours.length) fixed++
    }
    v.words.forEach((w) => {
      if (w.char_type_name === 'end') add(w.line_number, [s, a, ours.length, w.code_v2])
      else { const k = qw.indexOf(w); const [i, span] = map[k]; add(w.line_number, span > 1 ? [s, a, i, w.code_v2, span] : [s, a, i, w.code_v2]) }
    })
  }
  // أسطر بلا كلمات قبل بداية سورة: عنوان السورة ثم البسملة
  const out = [...lines.values()].sort((a, b) => a.n - b.n)
  const extra = []
  for (const L of out) {
    const f = L.w[0]
    if (f[1] === 1 && f[2] === 0) {
      const s = f[0]
      const hasBasmalah = s !== 1 && s !== 9
      if (hasBasmalah && !lines.has(L.n - 1)) extra.push({ n: L.n - 1, t: 'basmalah' })
      const hn = hasBasmalah ? L.n - 2 : L.n - 1
      if (!lines.has(hn)) extra.push({ n: hn, t: 'surah', s })
    }
  }
  const all = out.concat(extra).sort((a, b) => a.n - b.n)
  const first = verses[0].verse_key.split(':').map(Number), last = verses.at(-1).verse_key.split(':').map(Number)
  const sur = await getSurah(first[0]); const ay = sur.ayahs.find((x) => x.n === first[1])
  await fs.writeFile(new URL(`${p}.json`, OUT), JSON.stringify({ p, j: ay.j, h: ay.h, from: first, to: last, lines: all }))
}
const todo = Array.from({ length: 604 }, (_, i) => i + 1)

let i = 0
await Promise.all(Array.from({ length: 5 }, async () => { while (i < todo.length) { const p = todo[i++]; try { await page(p) } catch (e) { console.error(e.message); await new Promise((r) => setTimeout(r, 2000)); todo.push(p) } } }))
console.log('pages done; ayahs with word-count mismatch:', mismatches, 'resolved:', fixed, 'unresolved words:', bad.length)
console.log(bad.slice(0, 20).join('\n'))
