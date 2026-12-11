// يتحقق من أن كل كلمة/عبارة قرآنية في بيانات الدروس موجودة فعلاً في نص المصحف المعتمد.
import fs from 'node:fs'
const norm = (s) => s.normalize('NFC').replace(/[ً-ٰٟۖ-ۭؐ-ؚـ﻿]/g, '').replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ـ/g, '').replace(/\s+/g, ' ').trim()
const surah = (n) => JSON.parse(fs.readFileSync(`public/data/quran/${n}.json`, 'utf8'))
const all = Array.from({ length: 114 }, (_, i) => surah(i + 1))
const full = all.map((s) => s.ayahs.map((a) => norm(a.t)).join(' ')).join(' ')
const ayahText = (ref) => { const [s, a] = ref.split(':').map(Number); const ay = all[s - 1].ayahs.find((x) => x.n === a); return ay ? norm(ay.t) : null }

const { LETTERS, PAIRS } = await import('../src/data/letters.js')
const { ALL_RULES, WAQF_SCENARIOS } = await import('../src/data/tajweed.js')
const { LESSONS } = await import('../src/data/lessons.js')
const { FATIHA_FINDINGS } = await import('../src/engines/assessment.js')
let bad = 0
const check = (w, ref, where) => {
  const n = norm(w)
  if (ref) { const t = ayahText(ref); if (!t) { console.log('✗ no ayah', ref, where); bad++; return } if (!t.includes(n)) { console.log('✗', where, `«${w}»`, 'not in', ref, '→', t.slice(0, 60)); bad++ } }
  else if (!full.includes(n)) { console.log('✗', where, `«${w}» not found in Quran`); bad++ }
}
for (const l of LETTERS) for (const w of l.examples) check(w, null, `letter ${l.ch}`)
for (const p of PAIRS) for (const row of p.words) for (const w of row) check(w, null, `pair ${p.id}`)
for (const r of ALL_RULES) for (const e of r.examples) check(e.word, e.ref, `rule ${r.id}`)
for (const w of WAQF_SCENARIOS) if (!ayahText(w.ref)) { console.log('✗ waqf', w.id); bad++ }
for (const f of FATIHA_FINDINGS) check(f.word, `${f.surah}:${f.ayah}`, `finding ${f.id}`)
for (const L of Object.values(LESSONS)) {
  const items = [...(L.listen?.words || []), ...(L.distinguish?.items || []), L.apply, ...(L.master?.words || [])].filter(Boolean)
  for (const it of items) check(it.w || it.word, it.ref, `lesson ${L.id}`)
}
console.log(bad ? `${bad} problems` : 'all examples verified ✓')
