import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, Settings, Mic, BookOpen, ChevronLeft, RotateCcw, Flame, EyeOff, ListChecks, Search } from 'lucide-react'
import { Page } from '../components/Shell.jsx'
import { Section, Card, Chip, Bar, Ring, Demo, StateChip } from '../components/ui.jsx'
import { Monogram } from '../components/Brand.jsx'
import { IconMic, IconMushaf, IconTasmee, IconTest, IconSearch } from '../components/icons.jsx'
import { useStore } from '../store/useStore.js'
import { nextAction, recommendedLessons, dailySession } from '../engines/recommend.js'
import { SKILLS, SKILL_BY_ID, STAGES } from '../data/skills.js'
import { ar, greeting, relDay } from '../lib/format.js'

export default function Home() {
  const nav = useNavigate()
  const state = useStore()
  const { profile, skills, mistakes, reviews, history } = state
  const action = nextAction(state)
  const session = dailySession(state)
  const recs = recommendedLessons(state, 1)
  const attention = SKILLS.filter((s) => ['needsPractice', 'review'].includes(skills[s.id]?.state)).slice(0, 3)
  const dueReviews = reviews.filter((r) => !r.done).slice(0, 2)
  const mastered = SKILLS.filter((s) => ['aiMastery', 'humanMastery'].includes(skills[s.id]?.state)).length
  const last = history[0]
  const weekTotal = profile.weekMinutes.reduce((a, b) => a + b, 0)
  const improved = mistakes.filter((m) => m.status !== 'open').length

  return (
    <Page>
      <header className="px-5 pt-5 flex items-center gap-3">
        <Monogram size={42} />
        <div className="flex-1">
          <p className="text-xs text-[var(--color-ink-3)]">{greeting()}</p>
          <h1 className="font-semibold text-lg leading-tight">{profile.name || 'يا صديقي'}</h1>
        </div>
        <button onClick={() => nav('/teacher')} className="w-10 h-10 rounded-full card grid place-items-center relative" aria-label="التنبيهات"><Bell size={18} /><span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-[var(--color-gold)]" /></button>
        <button onClick={() => nav('/settings')} className="w-10 h-10 rounded-full card grid place-items-center" aria-label="الإعدادات"><Settings size={18} /></button>
      </header>

      <div className="px-5 mt-5 stagger">
        <div className="card-brand p-5 grain relative overflow-hidden">
          <div className="absolute -left-10 -bottom-16 w-48 h-48 rounded-full bg-[var(--color-gold)]/15 blur-2xl" />
          <div className="relative">
            <p className="text-[11px] tracking-wide opacity-75">رحلتك اليوم · المرحلة {ar(profile.stage + 1)} — {STAGES[profile.stage]}</p>
            <h2 className="display text-2xl mt-1.5">خطوة جديدة نحو الإتقان</h2>
            <p className="text-sm opacity-85 mt-1">{action.sub}</p>
            <button onClick={() => nav(action.to)} className="mt-4 w-full rounded-2xl bg-[var(--color-ivory)] text-[var(--color-forest)] font-semibold py-3.5 px-4 flex items-center gap-3 active:scale-[.99] transition shadow-lg">
              <span className="w-9 h-9 rounded-xl bg-[var(--color-forest)]/10 grid place-items-center">{action.type === 'review' ? <RotateCcw size={18} /> : action.type === 'read' ? <BookOpen size={18} /> : <Mic size={18} />}</span>
              <span className="flex-1 text-right"><span className="block text-[15px]">{action.title}</span><span className="block text-[11px] opacity-70 font-normal">{session.minutes ? `جلسة ${ar(session.minutes)} دقائق` : 'ابدأ الآن'}</span></span>
              <ChevronLeft size={18} />
            </button>
            <button onClick={() => nav('/session')} className="mt-2 text-xs opacity-80 underline-offset-4 hover:underline">عرض جلسة اليوم كاملة ({ar(session.items.length)} أنشطة)</button>
          </div>
        </div>
      </div>

      <Section title="لنُحسن تلاوتك حرفاً حرفاً" action="المهارات" onAction={() => nav('/academy/map')}>
        <div className="grid grid-cols-2 gap-3">
          <Card onClick={() => nav('/coach')} className="flex flex-col gap-2">
            <span className="w-10 h-10 rounded-xl bg-[var(--color-sage-100)] dark:bg-[rgba(120,153,135,.2)] grid place-items-center text-[var(--color-brand)] dark:text-[#9CCDB9]"><IconMic size={19} /></span>
            <p className="font-medium text-sm">تصحيح سريع</p><p className="text-[11px] text-[var(--color-ink-3)]">آية أو كلمة — ملاحظات فورية</p>
          </Card>
          <Card onClick={() => nav(last ? `/quran/${last.surah}` : '/quran/1')} className="flex flex-col gap-2">
            <span className="w-10 h-10 rounded-xl bg-[color-mix(in_oklab,var(--color-gold)_22%,transparent)] grid place-items-center text-[#6E5E2E] dark:text-[var(--color-gold-300)]"><IconMushaf size={19} /></span>
            <p className="font-medium text-sm">تابع القراءة</p><p className="text-[11px] text-[var(--color-ink-3)]">{last ? `سورة رقم ${ar(last.surah)} · آية ${ar(last.ayah)}` : 'سورة الفاتحة'}</p>
          </Card>
          <Card onClick={() => nav(last ? `/quran/${last.surah}?mode=hidden` : '/quran/112?mode=hidden')} className="flex flex-col gap-2">
            <span className="w-10 h-10 rounded-xl bg-[var(--color-rose-100)] dark:bg-[rgba(180,101,91,.2)] grid place-items-center text-[#8E4A41] dark:text-[#E7A79F]"><IconTasmee size={19} /></span>
            <p className="font-medium text-sm">التسميع</p><p className="text-[11px] text-[var(--color-ink-3)]">اقرأ من حفظك والآيات مخفية</p>
          </Card>
          <Card onClick={() => nav('/test')} className="flex flex-col gap-2">
            <span className="w-10 h-10 rounded-xl bg-[var(--color-surface-2)] grid place-items-center text-[var(--color-ink-2)]"><IconTest size={19} /></span>
            <p className="font-medium text-sm">اختبار الحفظ</p><p className="text-[11px] text-[var(--color-ink-3)]">من أي موضع، كما يختبرك الشيخ</p>
          </Card>
          <Card onClick={() => nav('/search')} className="flex flex-col gap-2 col-span-2 !flex-row items-center">
            <span className="w-10 h-10 rounded-xl bg-[var(--color-surface-2)] grid place-items-center text-[var(--color-ink-2)] shrink-0"><IconSearch size={19} /></span>
            <span className="flex-1"><span className="block font-medium text-sm">ابحث بصوتك</span><span className="block text-[11px] text-[var(--color-ink-3)]">اقرأ أي جزء من آية ويجدها ماهر</span></span>
            <ChevronLeft size={16} className="text-[var(--color-ink-3)]" />
          </Card>
        </div>
      </Section>

      {recs[0] && (
        <Section title="درس مقترح لك" action="الأكاديمية" onAction={() => nav('/academy')}>
          <Card onClick={() => nav(`/lesson/${recs[0].lesson.id}`)} className="flex items-center gap-3">
            <span className="w-14 h-14 rounded-2xl bg-[var(--color-brand)] text-[var(--color-ivory)] grid place-items-center quran text-3xl">{recs[0].lesson.letter || 'نّ'}</span>
            <div className="flex-1 min-w-0"><p className="font-semibold text-sm">{recs[0].lesson.title}</p><p className="text-xs text-[var(--color-ink-3)] truncate">{recs[0].reason}</p><p className="text-[11px] text-[var(--color-ink-3)] mt-1">{ar(recs[0].lesson.minutes)} دقائق · ٧ مراحل</p></div>
            <ChevronLeft size={18} className="text-[var(--color-ink-3)]" />
          </Card>
        </Section>
      )}

      <Section title="إتقانك الحالي" action="إتقاني" onAction={() => nav('/mastery')}>
        <Card className="flex items-center gap-4">
          <Ring value={mastered / SKILLS.length} size={64}><span className="text-sm font-semibold tabular">{ar(mastered)}</span></Ring>
          <div className="flex-1">
            <p className="text-sm font-medium">{ar(mastered)} مهارة متقنة من {ar(SKILLS.length)}</p>
            <p className="text-xs text-[var(--color-ink-3)]">{ar(improved)} أخطاء صُحّحت · {ar(mistakes.filter((m) => m.status === 'open').length)} قيد المعالجة</p>
            <Bar className="mt-2" value={mastered / SKILLS.length} />
          </div>
        </Card>
      </Section>

      {attention.length > 0 && (
        <Section title="مهارة تحتاج إلى عنايتك">
          <div className="flex flex-col gap-2">
            {attention.map((s) => (
              <Card key={s.id} onClick={() => nav(`/mastery/skill/${s.id}`)} className="flex items-center gap-3 !py-3">
                <span className="w-9 h-9 rounded-xl bg-[var(--color-amber-100)] dark:bg-[rgba(201,141,60,.18)] grid place-items-center quran text-lg text-[#7A5218] dark:text-[#EBC58A]">{s.letter || '•'}</span>
                <span className="flex-1 text-sm font-medium">{s.name}</span>
                <StateChip state={skills[s.id].state} />
              </Card>
            ))}
          </div>
        </Section>
      )}

      {dueReviews.length > 0 && (
        <Section title="أخطاء صُحّحت وحان وقت إعادة تقييمها">
          {dueReviews.map((r) => (
            <Card key={r.id} onClick={() => nav('/session')} className="flex items-center gap-3 !py-3 mb-2">
              <RotateCcw size={18} className="text-[var(--color-brand)] dark:text-[#9CCDB9]" />
              <span className="flex-1 text-sm">{SKILL_BY_ID[r.skill]?.name}</span>
              <Chip tone="gold">{relDay(r.due)}</Chip>
            </Card>
          ))}
        </Section>
      )}

      <Section title="ملخصك الأسبوعي">
        <Card>
          <div className="flex items-center gap-3">
            <div className="flex-1"><p className="text-sm font-medium">أحسنت، لقد تحسّن أداؤك</p><p className="text-xs text-[var(--color-ink-3)]">{ar(weekTotal)} دقيقة هذا الأسبوع · {ar(profile.streak)} أيام متتالية</p></div>
            <Flame size={20} className="text-[var(--color-gold-600)]" />
          </div>
          <div className="mt-4 flex items-end gap-1.5 h-14">
            {profile.weekMinutes.map((m, i) => <div key={i} className="flex-1 flex flex-col items-center gap-1"><div className="w-full rounded-md bg-[var(--color-brand)]" style={{ height: `${Math.max(6, (m / 20) * 48)}px`, opacity: m ? 0.9 : 0.15 }} /><span className="text-[9px] text-[var(--color-ink-3)]">{['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'][i]}</span></div>)}
          </div>
          <div className="mt-3 flex gap-2"><Demo /><Chip tone="sage">{ar(improved)} عادة نطق صُحّحت</Chip></div>
        </Card>
      </Section>
    </Page>
  )
}
