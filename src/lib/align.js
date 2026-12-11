// محاذاة الكلمات المسموعة مع نص المصحف — طبقة حقيقية (لا محاكاة).
// المدخل: كلمات متوقعة من النص المعتمد + كلمات أخرجها محرك التعرّف على الكلام.
// المخرج: حالة كل كلمة متوقعة (ok / near / miss / pending) وموضع القارئ الحالي.
// تنبيه: هذه محاذاة نصية؛ تكشف الكلمة المفقودة أو غير الواضحة، ولا تحكم على المخرج أو التجويد.
import { norm, splitWords } from './quran.js'

/** تطبيع مناسب لمخرجات التعرّف الصوتي (حروف فقط، توحيد التاء المربوطة والهمزات) */
export const asrNorm = (w) =>
  norm(w)
    .replace(/[^ء-ي]/g, '')
    .replace(/ة$/, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ء/g, '')

export const tokenize = (text) => String(text || '').split(/\s+/).map(asrNorm).filter(Boolean)

/** صيغة بديلة: الألف الخنجرية (ـٰ) تُكتب ألفاً كما يُخرجها محرك التعرّف (العلمين → العالمين) */
const altForm = (w) => asrNorm(String(w || '').normalize('NFC').replace(/\u0670/g, 'ا'))

/** أزواج الحروف التي يشيع الخلط بينها في النطق — رصدها نصياً دليل أولي لا حكم نهائي */
export const CONFUSABLE = [['ض', 'د'], ['ض', 'ظ'], ['ض', 'ز'], ['ق', 'ك'], ['س', 'ص'], ['ت', 'ط'], ['ذ', 'ز'], ['ث', 'س'], ['ح', 'ه'], ['ظ', 'ز'], ['ك', 'غ'], ['ع', 'ا'], ['ح', 'خ'], ['ط', 'د']]
const confusable = (a, b) => CONFUSABLE.some(([x, y]) => (a === x && b === y) || (a === y && b === x))

/** إن اختلفت الكلمتان في حرف واحد من أزواج الالتباس، يعيد {e, h, at} */
export function confusion(expectedN, heardN) {
  if (!expectedN || !heardN || expectedN.length !== heardN.length) return null
  let at = -1
  for (let k = 0; k < expectedN.length; k++) if (expectedN[k] !== heardN[k]) { if (at >= 0) return null; at = k }
  if (at < 0) return null
  return confusable(expectedN[at], heardN[at]) ? { e: expectedN[at], h: heardN[at], at } : null
}

/** قائمة الكلمات المتوقعة من آيات المصحف */
export function expectedWords(ayahs) {
  const out = []
  for (const a of ayahs) splitWords(a.t).forEach((w, i) => { const n = asrNorm(w), n2 = altForm(w); if (!n) return; out.push({ ayah: a.n, i, word: w, n, alts: n2 !== n ? [n, n2] : [n], key: `${a.n}:${i}` }) })
  return out
}

function lev(a, b) {
  const n = a.length, m = b.length
  if (!n) return m
  if (!m) return n
  let prev = new Array(m + 1), cur = new Array(m + 1)
  for (let j = 0; j <= m; j++) prev[j] = j
  for (let i = 1; i <= n; i++) {
    cur[0] = i
    for (let j = 1; j <= m; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost)
    }
    ;[prev, cur] = [cur, prev]
  }
  return prev[m]
}

export function sim(a, b) {
  if (!a || !b) return 0
  if (a === b) return 1
  return 1 - lev(a, b) / Math.max(a.length, b.length)
}
const simAlts = (alts, h) => Math.max(...alts.map((a) => sim(a, h)))

const threshold = (w) => (w.length <= 2 ? 1 : w.length === 3 ? 0.66 : 0.6)

const GAP_E = -1.0 // كلمة متوقعة لم تُسمع
const GAP_H = -0.8 // كلمة مسموعة ليست من النص

/**
 * محاذاة شبه شاملة (Needleman–Wunsch): الكلمات المتوقعة بعد آخر موضع مقروء لا تُحتسب خطأً.
 * @returns {{status: string[], sims: number[], pos: number, matched: number, near: number, missed: number[], extra: number, total: number, heard: number, coverage: number}}
 */
export function align(expected, heard) {
  const n = expected.length, m = heard.length
  const dp = Array.from({ length: n + 1 }, () => new Float64Array(m + 1))
  const bt = Array.from({ length: n + 1 }, () => new Uint8Array(m + 1)) // 0 diag · 1 skip expected · 2 extra heard
  for (let i = 1; i <= n; i++) { dp[i][0] = dp[i - 1][0] + GAP_E; bt[i][0] = 1 }
  for (let j = 1; j <= m; j++) { dp[0][j] = dp[0][j - 1] + GAP_H; bt[0][j] = 2 }
  const simCache = Array.from({ length: n }, () => new Float32Array(m))
  for (let i = 1; i <= n; i++) {
    const e = expected[i - 1].n
    for (let j = 1; j <= m; j++) {
      const s = simAlts(expected[i - 1].alts, heard[j - 1]); simCache[i - 1][j - 1] = s
      const diag = dp[i - 1][j - 1] + (s >= threshold(e) ? 1 + 2 * s : -1.5)
      const up = dp[i - 1][j] + GAP_E
      const left = dp[i][j - 1] + GAP_H
      if (diag >= up && diag >= left) { dp[i][j] = diag; bt[i][j] = 0 }
      else if (up >= left) { dp[i][j] = up; bt[i][j] = 1 }
      else { dp[i][j] = left; bt[i][j] = 2 }
    }
  }
  // نهاية حرة في النص المتوقع: نختار أفضل موضع توقف
  let end = 0, best = -Infinity
  for (let i = 0; i <= n; i++) if (dp[i][m] > best) { best = dp[i][m]; end = i }
  const status = new Array(n).fill('pending'), sims = new Array(n).fill(0), heardAs = new Array(n).fill(null), confusions = new Array(n).fill(null), heardIdx = new Array(n).fill(null)
  let i = end, j = m, extra = 0, matched = 0, near = 0
  const missed = []
  while (i > 0 || j > 0) {
    const b = i === 0 ? 2 : j === 0 ? 1 : bt[i][j]
    if (b === 0) {
      const s = simCache[i - 1][j - 1]
      if (s >= threshold(expected[i - 1].n)) {
        sims[i - 1] = s; heardAs[i - 1] = heard[j - 1]; heardIdx[i - 1] = j - 1
        const c = s < 1 ? expected[i - 1].alts.map((a) => confusion(a, heard[j - 1])).find(Boolean) : null
        if (c) { confusions[i - 1] = c; status[i - 1] = 'near'; near++ }
        else if (s >= 0.8) { status[i - 1] = 'ok'; matched++ } else { status[i - 1] = 'near'; near++ }
      }
      else { status[i - 1] = 'miss'; missed.push(i - 1); extra++ }
      i--; j--
    } else if (b === 1) { status[i - 1] = 'miss'; missed.push(i - 1); i-- }
    else { extra++; j-- }
  }
  missed.reverse()
  return { status, sims, heardAs, confusions, heardIdx, pos: end, matched, near, missed, extra, total: n, heard: m, coverage: n ? (matched + near) / n : 0 }
}

/** تخفيف الوميض أثناء القراءة الحية: لا نحكم بالغياب على آخر كلمتين قبل موضع القارئ */
export function settle(result, lag = 2) {
  const status = result.status.slice()
  for (let k = Math.max(0, result.pos - lag); k < result.pos; k++) if (status[k] === 'miss') status[k] = 'pending'
  return { ...result, status }
}

/** مرتبة القراءة التقريبية من عدد الكلمات والزمن (قياس تقريبي للوتيرة فقط) */
export function paceOf(words, ms) {
  if (!words || !ms) return null
  const wpm = Math.round((words / ms) * 60000)
  const level = wpm < 50 ? 'تحقيق' : wpm <= 85 ? 'تدوير' : 'حدر'
  return { wpm, level }
}
