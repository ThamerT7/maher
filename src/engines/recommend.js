// محرك التوصيات والجدولة التكيفية (محاكاة مبسطة لمبادئ: التعلم بالإتقان، التكرار المتباعد، نقل المهارة)
import { SKILLS, SKILL_BY_ID } from '../data/skills.js'
import { LESSONS, lessonForSkill } from '../data/lessons.js'
import { daysFrom } from '../lib/format.js'

export function nextAction(state) {
  const { skills, mistakes, lessons, reviews, profile } = state
  const today = new Date().toISOString().slice(0, 10)
  const due = reviews.filter((r) => r.due <= today && !r.done)
  if (due.length) { const s = SKILL_BY_ID[due[0].skill]; return { type: 'review', title: `إعادة تقييم: ${s.name}`, sub: 'حان وقت التثبيت في كلمات جديدة', to: `/lesson/${lessonForSkill(due[0].skill)?.id || 'mk-dad'}?stage=master`, skill: due[0].skill } }
  const open = mistakes.filter((m) => m.status === 'open').sort((a, b) => b.count * b.confidence - a.count * a.confidence)
  if (open.length) { const m = open[0]; const l = lessonForSkill(m.skill); return { type: 'fix', title: l ? l.title : 'تصحيح', sub: `لمعالجة: ${m.title}`, to: l ? `/lesson/${l.id}` : '/coach', skill: m.skill } }
  if (!profile.assessed) return { type: 'assess', title: 'التقييم التشخيصي', sub: 'سورة الفاتحة — ٣ دقائق', to: '/assessment' }
  const learning = SKILLS.find((s) => ['learning', 'needsPractice'].includes(skills[s.id]?.state))
  if (learning) { const l = lessonForSkill(learning.id); return { type: 'learn', title: l?.title || learning.name, sub: 'أكمل ما بدأت', to: l ? `/lesson/${l.id}` : '/academy/map', skill: learning.id } }
  return { type: 'read', title: 'تلاوة حرة', sub: 'اقرأ وسنقدم لك ملاحظات بعد الجلسة', to: '/quran/1' }
}

export function recommendedLessons(state, limit = 3) {
  const out = []
  const seen = new Set()
  for (const m of state.mistakes.filter((x) => x.status === 'open')) {
    const l = lessonForSkill(m.skill); if (l && !seen.has(l.id)) { seen.add(l.id); out.push({ lesson: l, reason: `بسبب: ${m.title}` }) }
  }
  for (const s of SKILLS) {
    const st = state.skills[s.id]?.state
    if (['learning', 'needsPractice', 'review'].includes(st)) { const l = lessonForSkill(s.id); if (l && !seen.has(l.id)) { seen.add(l.id); out.push({ lesson: l, reason: 'مهارة تحتاج إلى عنايتك' }) } }
  }
  for (const l of Object.values(LESSONS)) if (!seen.has(l.id)) { seen.add(l.id); out.push({ lesson: l, reason: 'الخطوة التالية في المنهج' }) }
  return out.slice(0, limit)
}

export function dailySession(state) {
  const items = []
  const act = nextAction(state)
  if (act.type === 'review') items.push({ kind: 'review', title: act.title, minutes: 3, to: act.to, done: false })
  const rec = recommendedLessons(state, 1)[0]
  if (rec) items.push({ kind: 'lesson', title: `درس: ${rec.lesson.title}`, minutes: rec.lesson.minutes, to: `/lesson/${rec.lesson.id}`, done: !!state.lessons[rec.lesson.id]?.completed })
  const open = state.mistakes.find((m) => m.status === 'open')
  if (open) items.push({ kind: 'drill', title: `تدريب نطق: ${open.word}`, minutes: 2, to: `/academy/makharij/${open.letter || 'ض'}`, done: false })
  items.push({ kind: 'recite', title: 'تلاوة قصيرة: سورة الفاتحة', minutes: 3, to: '/coach?surah=1', done: state.profile.assessed })
  const reinforcing = SKILLS.find((s) => state.skills[s.id]?.state === 'reinforcing')
  if (reinforcing) items.push({ kind: 'reinforce', title: `مراجعة: ${reinforcing.name}`, minutes: 2, to: '/academy/map', done: false })
  const budget = state.profile.dailyMinutes || 10
  let sum = 0; const fit = []
  for (const it of items) { if (sum + it.minutes <= budget + 2) { fit.push(it); sum += it.minutes } }
  return { items: fit.length ? fit : items.slice(0, 2), minutes: sum }
}

export const scheduleReview = (skill, days) => ({ id: `${skill}-${daysFrom(days)}`, skill, due: daysFrom(days), done: false, created: new Date().toISOString().slice(0, 10) })
