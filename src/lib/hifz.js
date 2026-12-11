// حساب لون كلمة في سجل الحفظ من آخر ١٢ جلسة قُرئت فيها من الذاكرة — الأحدث أثقل وزناً.
export const LEVELS = ['red', 'orange', 'yellow', 'green']
export const LEVEL_NAMES = { red: 'تتعثر فيها كثيراً', orange: 'أخطاء متوسطة', yellow: 'أخطاء عابرة', green: 'تحسّنت — تبقّى القليل' }

export function wordLevel(stat) {
  const sess = stat?.sessions || []
  if (!sess.length) return null
  let w = 0, bad = 0
  sess.forEach((x, i) => { const wt = 1 + i / sess.length; w += wt; if (!x[1]) bad += wt })
  const score = bad / w
  const mistakes = sess.filter((x) => !x[1]).length
  if (mistakes === 0) return null
  const level = score >= 0.5 ? 'red' : score >= 0.3 ? 'orange' : score >= 0.15 ? 'yellow' : 'green'
  // كم تلاوة صحيحة (في جلسات منفصلة) تلزم لإزالة اللون
  let need = 0, sim = sess.slice()
  while (need < 12) { const m = sim.filter((x) => !x[1]).length; if (!m) break; const last = sim.slice(-12); let ww = 0, bb = 0; last.forEach((x, i) => { const wt = 1 + i / last.length; ww += wt; if (!x[1]) bb += wt }); if (bb / ww < 0.15 && need > 0) break; sim = [...sim, ['', 1, 'sim']].slice(-12); need++ }
  return { level, score, total: sess.length, ok: sess.length - mistakes, mistakes, need: Math.max(1, need), confidence: Math.round((1 - score) * 100) }
}

/** ملخص سجل الحفظ لسورة: عدد الكلمات حسب اللون */
export function surahSummary(wordStats, surah) {
  const out = { red: 0, orange: 0, yellow: 0, green: 0, sessions: 0 }
  const pre = `${surah}:`
  for (const [k, v] of Object.entries(wordStats)) if (k.startsWith(pre)) { const l = wordLevel(v); if (l) out[l.level]++ }
  return out
}
