// يجلب تفسيرين موثّقين لكل آية ويحفظهما ملفات ثابتة لكل سورة: {رقم الآية: النص}
//  - التفسير الميسر (مجمع الملك فهد) عبر api.alquran.cloud (edition ar.muyassar)
//  - تفسير السعدي (تيسير الكريم الرحمن) عبر Quran.com API v4 (tafsir 91)
// لا يولّد نصاً؛ ينسخ المصدر كما هو (مع إزالة وسوم HTML من السعدي).
import fs from 'node:fs/promises'
const OUT = new URL('../public/data/tafsir/', import.meta.url)
const strip = (h) => h.replace(/<br\s*\/?>/g, '\n').replace(/<\/p>/g, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\n{3,}/g, '\n\n').trim()

// الميسر: المصحف كاملاً في طلب واحد
const m = await (await fetch('https://api.alquran.cloud/v1/quran/ar.muyassar')).json()
for (const s of m.data.surahs) {
  const o = {}
  for (const a of s.ayahs) o[a.numberInSurah] = a.text
  await fs.writeFile(new URL(`muyassar/${s.number}.json`, OUT), JSON.stringify(o))
}
console.log('muyassar: surahs', m.data.surahs.length)

// السعدي: سورة سورة
let i = 1, n = 0
await Promise.all(Array.from({ length: 4 }, async () => {
  while (i <= 114) {
    const s = i++
    for (let t = 0; t < 4; t++) {
      try {
        const r = await fetch(`https://api.quran.com/api/v4/tafsirs/91/by_chapter/${s}?per_page=300`)
        if (!r.ok) throw new Error(`${s}: ${r.status}`)
        const d = await r.json()
        const o = {}
        for (const x of d.tafsirs) { const a = Number(x.verse_key.split(':')[1]); const txt = strip(x.text || ''); if (txt) o[a] = txt }
        await fs.writeFile(new URL(`saadi/${s}.json`, OUT), JSON.stringify(o)); n++
        break
      } catch (e) { if (t === 3) console.error(String(e)); await new Promise((r) => setTimeout(r, 1500)) }
    }
  }
}))
console.log('saadi: surahs', n)
