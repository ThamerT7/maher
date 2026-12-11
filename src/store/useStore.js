import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { SKILLS } from '../data/skills.js'
import { scheduleReview } from '../engines/recommend.js'
import { todayKey } from '../lib/format.js'
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10) }

// بيانات تجريبية أولية لملف المتعلم — تُعلَّم في الواجهة بوضوح
const seedSkills = () => {
  const s = {}
  for (const k of SKILLS) s[k.id] = { state: 'unassessed', confidence: 0, evidence: 0, history: [] }
  const set = (id, state, confidence, evidence, history = []) => (s[id] = { state, confidence, evidence, history })
  set('letters', 'humanMastery', 0.98, 12, [[ '2026-10-02', 0.9 ], ['2026-10-20', 0.98]])
  set('harakat', 'aiMastery', 0.93, 9, [['2026-10-05', 0.8], ['2026-11-01', 0.93]])
  set('tanween-sukoon', 'aiMastery', 0.9, 7)
  set('shaddah', 'reinforcing', 0.82, 5, [['2026-10-12', 0.6], ['2026-11-10', 0.82]])
  set('long-vowels', 'aiMastery', 0.9, 8)
  set('words', 'aiMastery', 0.88, 10)
  set('phrases', 'reinforcing', 0.8, 6)
  set('mk-halq', 'aiMastery', 0.85, 6, [['2026-10-18', 0.62], ['2026-11-14', 0.85]])
  set('mk-lisan-aqsa', 'reinforcing', 0.78, 4)
  set('mk-lisan-wasat', 'learning', 0.55, 2)
  set('tj-nun', 'needsPractice', 0.58, 5, [['2026-10-25', 0.5], ['2026-11-20', 0.58]])
  set('tj-ghunna', 'aiMastery', 0.86, 6)
  set('tj-madd-tabii', 'aiMastery', 0.9, 7)
  set('wq-signs', 'learning', 0.6, 2)
  return s
}

const seedMistakes = () => [
  { id: 'm-nun-ikhfa', title: 'إظهار النون الواجب إخفاؤها', skill: 'tj-nun', category: 'tajweed', letter: 'ن', rule: 'ikhfa', word: 'مِن شَرِّ', surah: 113, count: 4, confidence: 0.72, status: 'open', history: [['2026-11-08', 'رُصد'], ['2026-11-15', 'رُصد'], ['2026-11-22', 'رُصد'], ['2026-11-28', 'رُصد']] },
  { id: 'm-qaf', title: 'ترقيق القاف إلى كاف', skill: 'mk-lisan-aqsa', category: 'makharij', letter: 'ق', word: 'ٱلْفَلَقِ', surah: 113, count: 3, confidence: 0.81, status: 'corrected', history: [['2026-10-20', 'رُصد'], ['2026-10-27', 'رُصد'], ['2026-11-05', 'تحسن'], ['2026-11-14', 'تأكد التحسن']] },
  { id: 'm-madd-arid', title: 'تفاوت المد العارض بين رؤوس الآي', skill: 'tj-madd-far', category: 'timing', word: 'ٱلْعَٰلَمِينَ', surah: 1, count: 2, confidence: 0.55, status: 'open', history: [['2026-11-18', 'رُصد'], ['2026-11-25', 'رُصد']] },
  { id: 'm-ha', title: 'إضعاف هاء الضمير', skill: 'mk-halq', category: 'makharij', letter: 'ه', word: 'عَلَيْهِمْ', surah: 1, count: 2, confidence: 0.64, status: 'corrected', history: [['2026-10-18', 'رُصد'], ['2026-11-02', 'تحسن']] },
]

const initial = () => ({
  profile: { name: '', level: null, goals: [], dailyMinutes: 10, onboarded: false, assessed: false, stage: 1, reciter: 'ar.husary', fontScale: 1, tajweedColors: true, consent: { mic: false, retain: 'session', share: false, train: false }, joined: todayKey(), streak: 4, weekMinutes: [12, 8, 15, 0, 10, 9, 0] },
  skills: seedSkills(),
  mistakes: seedMistakes(),
  lessons: {},
  reviews: [{ id: 'r-ghunna', skill: 'tj-ghunna', due: todayKey(), done: false, created: '2026-11-26' }],
  bookmarks: [{ surah: 1, ayah: 1 }, { surah: 112, ayah: 1 }],
  history: [{ surah: 1, ayah: 1, at: '2026-11-30' }, { surah: 113, ayah: 1, at: '2026-11-29' }, { surah: 114, ayah: 1, at: '2026-11-28' }],
  assessments: [],
  wordStats: {},   // "s:a:i" → { sessions: [[date, ok(0|1), mode]] } — من جلسات الحفظ (مخفي/اختبار) فقط
  sessions: [],    // سجل الجلسات: {at, mode, surah, from, to, words, ok, missed, peeked, extra, durationMs}
  goals: [],       // أهداف: {id, kind, surah|juz, cadence, created}
  journey: { fatihaRead: false, issueFound: false, lessonDone: false, applied: false, reviewScheduled: false },
  events: [],
})

export const useStore = create(
  persist(
    (set, get) => ({
      ...initial(),
      setProfile: (p) => set((s) => ({ profile: { ...s.profile, ...p } })),
      setConsent: (c) => set((s) => ({ profile: { ...s.profile, consent: { ...s.profile.consent, ...c } } })),
      logEvent: (e) => set((s) => ({ events: [{ at: new Date().toISOString(), ...e }, ...s.events].slice(0, 200) })),

      setSkill: (id, patch) => set((s) => {
        const prev = s.skills[id] || { state: 'unassessed', confidence: 0, evidence: 0, history: [] }
        const next = { ...prev, ...patch }
        if (patch.confidence != null) next.history = [...prev.history, [todayKey(), patch.confidence]]
        return { skills: { ...s.skills, [id]: next } }
      }),

      recordAssessment: (result) => set((s) => {
        const skills = { ...s.skills }
        const mistakes = [...s.mistakes]
        const bump = (id, patch) => { const prev = skills[id] || { state: 'unassessed', confidence: 0, evidence: 0, history: [] }; skills[id] = { ...prev, ...patch, evidence: prev.evidence + 1, history: [...prev.history, [todayKey(), patch.confidence]] } }
        // لا تُسجَّل مهارات ولا أخطاء إلا من نتيجة مُتحقَّق منها (تلاوة سُمعت فعلاً) أو من عرض توضيحي صريح
        const countable = result.verified || result.demoOnly
        if (countable) for (const f of result.findings) {
          if (f.confidence >= 0.7 && f.skill) {
            bump(f.skill, { state: 'needsPractice', confidence: 1 - f.confidence })
            const key = `m-${f.skill}`
            const ex = mistakes.find((m) => m.id === key)
            if (ex) { ex.count += 1; ex.history = [...ex.history, [todayKey(), 'رُصد']]; ex.status = 'open' }
            else mistakes.unshift({ id: key, title: f.title, skill: f.skill, category: f.category, letter: f.letter, word: f.word, surah: f.surah, ayah: f.ayah, count: 1, confidence: f.confidence, status: 'open', demo: !!f.demo, history: [[todayKey(), 'رُصد']] })
          }
        }
        if (result.verified) {
          const rec = result.recognition
          const clean = rec && rec.missed.length === 0
          if (clean) bump('phrases', { state: 'aiMastery', confidence: Math.round(rec.coverage * 100) / 100 })
          else if (rec && rec.missed.length) bump('phrases', { state: 'needsPractice', confidence: Math.round(rec.coverage * 100) / 100 })
        }
        if (result.demo || result.demoOnly) bump('wq-signs', { state: 'aiMastery', confidence: 0.84 })
        return { skills, mistakes, profile: { ...s.profile, assessed: s.profile.assessed || countable }, assessments: [{ at: new Date().toISOString(), surah: result.surah || 1, findings: result.findings.length, verified: !!result.verified, result }, ...s.assessments], journey: { ...s.journey, fatihaRead: s.journey.fatihaRead || !!result.verified, issueFound: s.journey.issueFound || result.findings.length > 0 } }
      }),

      lessonProgress: (id, patch) => set((s) => ({ lessons: { ...s.lessons, [id]: { ...(s.lessons[id] || { stage: 0, attempts: 0 }), ...patch } } })),

      completeLesson: ({ lessonId, skill, masteryConfidence, reviewDays }) => set((s) => {
        const prev = s.skills[skill] || { state: 'unassessed', confidence: 0, evidence: 0, history: [] }
        const evidence = prev.evidence + 2
        const state = masteryConfidence >= 0.8 && evidence >= 3 ? 'reinforcing' : 'needsPractice'
        const skills = { ...s.skills, [skill]: { ...prev, state, confidence: masteryConfidence, evidence, history: [...prev.history, [todayKey(), masteryConfidence]] } }
        const mistakes = s.mistakes.map((m) => (m.skill === skill && m.status === 'open' ? { ...m, status: 'improving', history: [...m.history, [todayKey(), 'تحسن']] } : m))
        const review = scheduleReview(skill, reviewDays)
        const reviews = s.reviews.some((r) => r.skill === skill && !r.done) ? s.reviews : [...s.reviews, review]
        return { skills, mistakes, reviews, lessons: { ...s.lessons, [lessonId]: { ...(s.lessons[lessonId] || {}), completed: true, completedAt: todayKey(), stage: 6 } }, journey: { ...s.journey, lessonDone: true, applied: true, reviewScheduled: true } }
      }),

      completeReview: (reviewId, passed) => set((s) => {
        const r = s.reviews.find((x) => x.id === reviewId); if (!r) return {}
        const prev = s.skills[r.skill]
        const skills = { ...s.skills, [r.skill]: { ...prev, state: passed ? 'aiMastery' : 'needsPractice', confidence: passed ? Math.min(0.95, prev.confidence + 0.1) : Math.max(0.3, prev.confidence - 0.15), evidence: prev.evidence + 1, history: [...prev.history, [todayKey(), passed ? Math.min(0.95, prev.confidence + 0.1) : prev.confidence - 0.15]] } }
        const mistakes = s.mistakes.map((m) => (m.skill === r.skill ? { ...m, status: passed ? 'corrected' : 'open', history: [...m.history, [todayKey(), passed ? 'تأكد التحسن' : 'رُصد']] } : m))
        return { skills, mistakes, reviews: s.reviews.map((x) => (x.id === reviewId ? { ...x, done: true, passed } : x)) }
      }),

      toggleBookmark: (surah, ayah) => set((s) => { const ex = s.bookmarks.some((b) => b.surah === surah && b.ayah === ayah); return { bookmarks: ex ? s.bookmarks.filter((b) => !(b.surah === surah && b.ayah === ayah)) : [{ surah, ayah }, ...s.bookmarks] } }),
      /** تسجيل جلسة تلاوة (متابعة/تسميع/اختبار). أخطاء الكلمات تُحتسب في سجل الحفظ فقط عند القراءة من الذاكرة */
      recordSession: (sess) => set((s) => {
        const at = todayKey()
        const wordStats = { ...s.wordStats }
        if (sess.mode === 'hidden' || sess.mode === 'test') {
          const touch = (key, ok) => { const prev = wordStats[key] || { sessions: [] }; const last = prev.sessions[prev.sessions.length - 1]; if (last && last[0] === at && last[2] === sess.id) return; wordStats[key] = { sessions: [...prev.sessions, [at, ok ? 1 : 0, sess.id]].slice(-12) } }
          for (const k of sess.okKeys || []) touch(k, true)
          for (const k of [...(sess.missedKeys || []), ...(sess.peekedKeys || [])]) touch(k, false)
        }
        const today = new Date().getDay()
        const weekMinutes = [...s.profile.weekMinutes]; weekMinutes[today] = (weekMinutes[today] || 0) + Math.max(1, Math.round((sess.durationMs || 0) / 60000))
        const lastAt = s.sessions[0]?.at?.slice(0, 10)
        const streak = lastAt === at ? s.profile.streak : lastAt === daysAgo(1) ? s.profile.streak + 1 : 1
        return { wordStats, sessions: [{ at: new Date().toISOString(), ...sess }, ...s.sessions].slice(0, 300), profile: { ...s.profile, weekMinutes, streak } }
      }),
      clearWordMistake: (key, idx) => set((s) => { const prev = s.wordStats[key]; if (!prev) return {}; const sessions = prev.sessions.filter((_, i) => i !== idx); return { wordStats: { ...s.wordStats, [key]: { sessions } } } }),
      addGoal: (g) => set((s) => ({ goals: [{ id: `g-${Date.now()}`, created: todayKey(), ...g }, ...s.goals] })),
      removeGoal: (id) => set((s) => ({ goals: s.goals.filter((g) => g.id !== id) })),
      visit: (surah, ayah) => set((s) => ({ history: [{ surah, ayah, at: todayKey() }, ...s.history.filter((h) => h.surah !== surah)].slice(0, 20) })),
      resetAll: () => set(initial()),
    }),
    { name: 'maher-v1' },
  ),
)

export const selectSkillState = (id) => (s) => s.skills[id]?.state || 'unassessed'
