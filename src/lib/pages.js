// صفحات مصحف المدينة (604 صفحة × 15 سطراً): تخطيط الأسطر ورموز الكلمات من Quran.com (نص Tanzil + خطوط QCF v2 لمجمع الملك فهد).
// كل كلمة في الصفحة: [سورة، آية، فهرس الكلمة في بياناتنا، رمز الحرف في خط الصفحة، (امتداد اختياري)].
import { loadSurah } from './quran.js'

const pages = new Map()
const fonts = new Map()
export const TOTAL_PAGES = 604
export const fontName = (p) => `qcf2-p${p}`

export function loadPage(p) {
  p = Number(p)
  if (pages.has(p)) return pages.get(p)
  const pr = fetch(`${import.meta.env.BASE_URL}data/pages/${p}.json`).then((r) => r.json()).then(async (d) => {
    const ids = [...new Set(d.lines.flatMap((l) => (l.w || []).map((w) => w[0]).concat(l.s ? [l.s] : [])))]
    const texts = {}
    for (const s of ids) texts[s] = await loadSurah(s)
    return { ...d, surahs: ids, texts }
  })
  pages.set(p, pr)
  return pr
}

/** يسجّل خط الصفحة مرة واحدة ويعد بتحميله */
export function loadFont(p) {
  p = Number(p)
  if (fonts.has(p)) return fonts.get(p)
  const pr = (async () => {
    if (typeof FontFace === 'undefined') return
    const f = new FontFace(fontName(p), `url(${import.meta.env.BASE_URL}fonts/qcf2/p${p}.woff2) format("woff2")`, { display: 'block' })
    await f.load()
    document.fonts.add(f)
  })()
  pr.catch(() => fonts.delete(p)) // لا نحفظ الفشل حتى تُعاد المحاولة عند العودة للصفحة
  fonts.set(p, pr)
  return pr
}

export const preloadPage = (p) => { if (p >= 1 && p <= TOTAL_PAGES) { loadPage(p); loadFont(p) } }

/** الصفحة التي تقع فيها آية */
export const pageOfAyah = (surah, ayahN) => surah?.ayahs.find((a) => a.n === ayahN)?.p || surah?.ayahs[0]?.p || 1
