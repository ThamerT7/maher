// تحليل سطحي للكلمة لأغراض العرض (الحروف، والأحكام الظاهرة إملائياً). ليس حكماً تجويدياً معتمداً.
import { RULE_BY_ID } from '../data/tajweed.js'
import { letter as L } from '../data/letters.js'

const MARKS = /[ً-ْٰۖ-ۭؐ-ؚـٓ]/g
const SUKUN = 'ْ', SHADDA = 'ّ', MADD = 'ٓ'
const TANWEEN = /[ًٌٍ]/
const base = (w) => Array.from(w.replace(MARKS, '')).map((c) => (c === 'ٱ' || c === 'أ' || c === 'إ' || c === 'آ' ? (c === 'ٱ' ? 'ا' : 'ء') : c))

export function analyzeWord(word, nextWord) {
  const chars = Array.from(word)
  const letters = []
  for (const c of base(word)) { const l = L(c); if (l && !letters.includes(l)) letters.push(l) }
  const rules = new Set()
  const nextFirst = nextWord ? base(nextWord)[0] : null
  const lastBase = base(word).at(-1)
  // غنة / مشدد
  for (let i = 0; i < chars.length - 1; i++) if ((chars[i] === 'ن' || chars[i] === 'م') && chars[i + 1] === SHADDA) rules.add('mushaddad')
  // قلقلة
  for (let i = 0; i < chars.length; i++) if ('قطبجد'.includes(chars[i]) && (chars[i + 1] === SUKUN || i === chars.length - 1 || (chars[i + 1] && /[ً-ِ]/.test(chars[i + 1]) && i + 2 >= chars.length))) rules.add('qalqala')
  // مد لازم / متصل
  if (chars.includes(MADD)) { const i = chars.indexOf(MADD); const after = chars.slice(i + 1).find((c) => !MARKS.test(c) && c !== SHADDA); rules.add(after && 'ءأإؤئ'.includes(after) ? 'madd-muttasil' : 'madd-lazim') }
  // النون الساكنة والتنوين بين الكلمتين
  const endsNunSakin = /نْ?$/.test(word) && !/ن[ً-ِ]$/.test(word)
  const endsTanween = TANWEEN.test(chars.at(-1)) || TANWEEN.test(chars.at(-2) || '')
  if ((endsNunSakin || endsTanween) && nextFirst) {
    if ('ءهعحغخ'.includes(nextFirst)) rules.add('idhhar')
    else if ('ينمو'.includes(nextFirst)) rules.add('idgham-ghunna')
    else if ('لر'.includes(nextFirst)) rules.add('idgham-no-ghunna')
    else if (nextFirst === 'ب') rules.add('iqlab')
    else rules.add('ikhfa')
  }
  // النون الساكنة داخل الكلمة
  for (let i = 0; i < chars.length - 2; i++) if (chars[i] === 'ن' && chars[i + 1] === SUKUN) { const nx = chars[i + 2]; if ('ءهعحغخ'.includes(nx)) rules.add('idhhar'); else if (nx === 'ب') rules.add('iqlab'); else if (!'ينمولر'.includes(nx)) rules.add('ikhfa') }
  // الميم الساكنة
  if (/مْ$/.test(word) && nextFirst) rules.add(nextFirst === 'ب' ? 'ikhfa-shafawi' : nextFirst === 'م' ? 'idgham-shafawi' : 'idhhar-shafawi')
  // لام الجلالة
  if (/^(ٱللَّه|لِلَّه|وَٱللَّه|بِٱللَّه|تَٱللَّه)/.test(word)) rules.add('lam-jalala')
  // الراء
  if (base(word).includes('ر')) rules.add('ra')
  // همزة الوصل
  if (word.startsWith('ٱ')) rules.add('hamza')
  // مد طبيعي ظاهر
  if (/[َ]ا|[ُ]و|[ِ]ي|ٰ/.test(word) && !rules.has('madd-lazim') && !rules.has('madd-muttasil')) rules.add('madd-tabii')
  // حرف استعلاء
  if (letters.some((l) => 'خصضغطقظ'.includes(l.ch))) rules.add('istila-letters')
  return { letters, rules: [...rules].map((id) => RULE_BY_ID[id]).filter(Boolean) }
}
