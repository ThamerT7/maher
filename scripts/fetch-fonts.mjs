// يجلب خطوط صفحات مصحف المدينة (QCF v2، مجمع الملك فهد لطباعة المصحف) من مستودع quran.com المفتوح بمراجعة مثبتة.
import fs from 'node:fs/promises'
const REV = '74eb4e20f4e78cc11c055a3e130136e8dbb7743e'
const OUT = new URL('../public/fonts/qcf2/', import.meta.url)
await fs.mkdir(OUT, { recursive: true })
const todo = Array.from({ length: 604 }, (_, i) => i + 1)
let i = 0, n = 0
await Promise.all(Array.from({ length: 8 }, async () => {
  while (i < todo.length) {
    const p = todo[i++]; const f = new URL(`p${p}.woff2`, OUT)
    try { const st = await fs.stat(f); if (st.size > 1000) continue } catch {}
    for (let t = 0; t < 4; t++) {
      try {
        const r = await fetch(`https://raw.githubusercontent.com/quran/quran.com-frontend-next/${REV}/public/fonts/quran/hafs/v2/woff2/p${p}.woff2`)
        if (!r.ok) throw new Error(`${p}: ${r.status}`)
        await fs.writeFile(f, Buffer.from(await r.arrayBuffer())); n++; break
      } catch (e) { if (t === 3) throw e; await new Promise((r) => setTimeout(r, 1500)) }
    }
  }
}))
console.log('fonts fetched:', n)
