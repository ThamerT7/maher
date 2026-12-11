import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Sparkles, Target, Compass, CalendarDays, Repeat, EarOff, Ear, UserCheck, FlaskConical } from 'lucide-react'
import { Demo, Chip, Card, Section } from '../components/ui.jsx'
import Radar from '../components/Radar.jsx'
import QuranText from '../components/QuranText.jsx'
import { DIMENSIONS, STAGES } from '../data/skills.js'
import { useStore } from '../store/useStore.js'
import { useSurah } from '../hooks/useSurah.js'
import { dailySession } from '../engines/recommend.js'
import { CATEGORIES, REASONS, assessRecitation } from '../engines/assessment.js'
import { ar, cx } from '../lib/format.js'

export default function AssessmentResults() {
  const nav = useNavigate()
  const state = useStore()
  const recordAssessment = useStore((s) => s.recordAssessment)
  const last = state.assessments[0]?.result
  const surah = useSurah(1)
  const [busy, setBusy] = useState(false)
  if (!last) return <div className="p-6 text-sm text-[var(--color-ink-3)]">لا توجد نتيجة بعد.</div>

  const rec = last.recognition
  const findings = last.findings || []
  const real = findings.filter((f) => f.source === 'asr')
  const demo = findings.filter((f) => f.demo)
  const strengths = last.strengths || []
  const session = dailySession(state)

  const showDemo = async () => { setBusy(true); const r = await assessRecitation({ surah: 1, mode: 'diagnostic', demoOnly: true }); recordAssessment({ ...r, surah: 1 }); setBusy(false) }

  // ---- لم نتحقق من التلاوة ----
  if (!last.verified && !last.demoOnly) {
    const R = REASONS[last.reason] || REASONS.error
    return (
      <div className="flex-1 overflow-y-auto">
        <div className="mx-0 rounded-none rounded-b-[36px] px-6 pt-10 pb-8 relative overflow-hidden bg-[var(--color-surface-2)]">
          <div className="relative stagger">
            <span className="w-12 h-12 rounded-2xl bg-[var(--color-rose-100)] dark:bg-[rgba(180,101,91,.2)] grid place-items-center text-[#8E4A41] dark:text-[#E7A79F]"><EarOff size={22} /></span>
            <h1 className="text-2xl font-semibold mt-4 leading-snug">{R.title}</h1>
            <p className="text-sm text-[var(--color-ink-2)] mt-2 leading-relaxed">{R.text}</p>
          </div>
        </div>
        {rec && rec.heard > 0 && (
          <Section title="ما سمعه المحرك">
            <Card>
              <p className="text-xs text-[var(--color-ink-3)]">تعرّفنا على {ar(rec.matched + rec.near)} من {ar(rec.total)} كلمة من السورة، و{ar(rec.extra)} كلمة خارج النص.</p>
              <p className="text-sm mt-2 leading-relaxed text-[var(--color-ink-2)]" dir="rtl">«{rec.heardText.slice(0, 220)}{rec.heardText.length > 220 ? '…' : ''}»</p>
            </Card>
          </Section>
        )}
        <Section title="لماذا لا نعطيك نتيجة؟">
          <Card className="text-sm leading-relaxed text-[var(--color-ink-2)]">لا يقول ماهر «أحسنت» إلا على تلاوة سمعها وطابقها بنص المصحف. أي نتيجة بلا هذا الدليل تكون غشاً لك، ولا نفعله.</Card>
        </Section>
        <div className="px-6 py-8 flex flex-col gap-2">
          <button className="btn btn-primary w-full" onClick={() => nav('/assessment', { replace: true })}><Repeat size={16} /> أعد تلاوة الفاتحة</button>
          <button className="btn btn-ghost w-full text-sm" onClick={() => nav('/teacher')}><UserCheck size={15} /> اطلب مراجعة معلّم بدلاً من ذلك</button>
          {(last.reason === 'unsupported' || last.reason === 'declined') && state.profile.demoMode !== false && <button disabled={busy} className="btn btn-ghost w-full text-sm" onClick={showDemo}><FlaskConical size={15} /> {busy ? '…' : 'اعرض نتيجة توضيحية (ليست تقييماً لصوتي)'}</button>}
          <button className="btn btn-ghost w-full text-xs text-[var(--color-ink-3)]" onClick={() => nav('/home')}>تخطَّ التقييم الآن</button>
        </div>
      </div>
    )
  }

  // ---- نتيجة (متحقَّق منها أو توضيحية صريحة) ----
  const missedCount = rec ? rec.missed.length : 0
  const nearCount = rec ? rec.nearWords.length : 0
  const clean = last.verified && missedCount === 0 && nearCount === 0
  const flags = new Map()
  for (const f of real) flags.set(`${f.ayah}:${f.i}`, f.confidence >= 0.7 ? 'hard' : 'soft')
  const values = DIMENSIONS.map((d) => {
    if (d.id === 'accuracy') return last.verified ? Math.max(0.1, rec.coverage - missedCount * 0.05) : null
    if (d.id === 'fluency') return last.verified ? 0.7 : null
    if (last.demo || last.demoOnly) return { makharij: 0.58, tajweed: 0.74, timing: 0.66, waqf: 0.84 }[d.id] ?? null
    return null
  })
  const majorDemo = demo.filter((f) => f.severity === 'major' && f.confidence >= 0.7)
  const headline = last.demoOnly ? 'نتيجة توضيحية — ليست تقييماً لصوتك.' : clean ? `أحسنت، ${state.profile.name}. كلماتك كلها وصلت كما في المصحف.` : missedCount ? `سمعناك، ${state.profile.name}. ${ar(missedCount)} ${missedCount === 1 ? 'كلمة لم تصل' : 'كلمات لم تصل'} واضحة.` : `سمعناك، ${state.profile.name}. الكلمات وصلت، وبعضها يستحق توضيحاً.`
  const sub = last.demoOnly ? 'هذه الأمثلة تمثّل شكل التغذية الراجعة من محرك معتمد؛ لم نسمع تلاوتك.' : `تعرّفنا على ${ar(rec.matched + rec.near)} من ${ar(rec.total)} كلمة${last.pace ? `، بوتيرة تقارب مرتبة ${last.pace.level}` : ''}.${demo.length ? ' وأدناه مثال توضيحي لما سيضيفه تحليل المخارج لاحقاً.' : ''}`

  return (
    <div className="flex-1 overflow-y-auto">
      <div className={cx('mx-0 rounded-none rounded-b-[36px] px-6 pt-10 pb-8 grain relative overflow-hidden', last.demoOnly ? 'bg-[var(--color-surface-2)]' : 'card-brand')}>
        <div className="absolute inset-0 pattern opacity-40" style={{ filter: 'invert(1)' }} />
        <div className="relative stagger">
          {last.demoOnly ? <Demo>نتيجة توضيحية</Demo> : <Chip className="!bg-white/15 !text-[var(--color-gold-300)] !border-white/30 !text-[10px]"><Ear size={12} /> مبنيّة على ما سمعه محرك التعرّف</Chip>}
          <h1 className="text-2xl font-semibold mt-3 leading-snug">{headline}</h1>
          <p className={cx('text-sm mt-2 leading-relaxed', last.demoOnly ? 'text-[var(--color-ink-2)]' : 'opacity-80')}>{sub}</p>
        </div>
      </div>

      {last.verified && surah && (
        <Section title="كلماتك على المصحف" className="!mt-5">
          <Card className="pattern">
            <QuranText ayahs={surah.ayahs} scale={0.85} flags={flags} onWord={(w) => { const f = real.find((x) => x.ayah === w.ayah.n && x.i === w.i); if (f) nav(`/coach/error/${f.id}`) }} />
            <div className="mt-3 flex items-center gap-2 text-[11px] text-[var(--color-ink-3)]"><span className="w-3 h-[3px] rounded bg-[var(--color-rose)]" /> لم تصل <span className="w-3 h-[3px] rounded bg-[var(--color-amber)] ms-2" /> غير واضحة / حرف ملتبس {real.length > 0 && <span className="ms-auto">اضغط على الكلمة</span>}</div>
          </Card>
        </Section>
      )}

      <Section title="خريطة تقييمك">
        <Card>
          <Radar dims={DIMENSIONS} values={values} />
          <div className="flex flex-wrap gap-2 mt-2 justify-center text-[11px]">
            {last.verified && <Chip tone="brand">مقيس فعلاً: السلامة، الطلاقة</Chip>}
            {(last.demo || last.demoOnly) && <Chip tone="amber">توضيحي: المخارج، التجويد، الأزمنة، الوقف</Chip>}
            <Chip>لم يُقيَّم: {DIMENSIONS.filter((d, k) => values[k] == null).map((d) => d.short).join('، ') || '—'}</Chip>
          </div>
        </Card>
      </Section>

      {real.length > 0 && (
        <Section title="ملاحظات من تلاوتك">
          <div className="flex flex-col gap-2">
            {real.map((f) => (
              <Card key={f.id} onClick={() => nav(`/coach/error/${f.id}`)} className="flex items-start gap-3">
                <span className={cx('w-11 h-11 rounded-xl grid place-items-center quran text-xl shrink-0', f.confidence >= 0.7 ? 'bg-[var(--color-rose-100)] text-[#8E4A41] dark:bg-[rgba(180,101,91,.2)] dark:text-[#E7A79F]' : 'bg-[var(--color-amber-100)] text-[#7A5218] dark:bg-[rgba(201,141,60,.18)] dark:text-[#EBC58A]')}>{f.letter || 'ـٰ'}</span>
                <div className="flex-1 min-w-0"><p className="font-medium text-sm leading-snug">{f.title}</p><p className="text-[11px] text-[var(--color-ink-3)] mt-0.5">{CATEGORIES[f.category]} · آية {ar(f.ayah)}</p><div className="flex gap-1.5 mt-1.5 flex-wrap"><Chip className="!text-[10px]" tone={f.confidence >= 0.7 ? 'rose' : 'amber'}>{f.confidence >= 0.7 ? 'مرجّح' : 'يحتاج تأكيداً'} {ar(Math.round(f.confidence * 100))}٪</Chip><Chip className="!text-[10px]"><Ear size={11} /> دليل سمعي</Chip></div></div>
                <ArrowLeft size={18} className="text-[var(--color-ink-3)] mt-1" />
              </Card>
            ))}
          </div>
        </Section>
      )}

      <Section title="ما ثبت">
        <div className="flex flex-col gap-2">
          {strengths.filter((s) => !s.demo).map((s) => <div key={s.k} className="card p-3.5 flex gap-3 items-start"><Sparkles size={18} className="text-[var(--color-gold-600)] shrink-0 mt-0.5" /><div><p className="font-medium text-sm">{s.k}</p><p className="text-xs text-[var(--color-ink-2)] mt-0.5">{s.text}</p></div></div>)}
          {strengths.filter((s) => !s.demo).length === 0 && <p className="text-xs text-[var(--color-ink-3)]">لا شيء مقيس فعلاً في هذه النتيجة.</p>}
        </div>
      </Section>

      {demo.length > 0 && (
        <Section title="مثال توضيحي: تحليل المخارج">
          <div className="card p-3 mb-2 flex items-start gap-2 text-xs text-[var(--color-ink-2)] border-dashed"><FlaskConical size={15} className="shrink-0 mt-0.5 text-[var(--color-amber)]" /><span>هذه الملاحظات <b>محاكاة</b> لشكل ما يقدّمه محرك تحليل فونيمي معتمد؛ ليست مستخرجة من صوتك. يمكنك إخفاءها من الإعدادات.</span></div>
          {majorDemo.slice(0, 1).map((f) => (
            <Card key={f.id} onClick={() => nav(`/coach/error/${f.id}`)} className="border-[var(--color-rose)]/30">
              <div className="flex items-start gap-3">
                <span className="w-12 h-12 rounded-2xl bg-[var(--color-rose-100)] dark:bg-[rgba(180,101,91,.2)] grid place-items-center quran text-2xl text-[#8E4A41] dark:text-[#E7A79F]">{f.letter}</span>
                <div className="flex-1">
                  <div className="flex items-center gap-2"><p className="font-semibold">{f.title}</p><Demo>محاكاة</Demo></div>
                  <p className="text-xs text-[var(--color-ink-2)] mt-1">{CATEGORIES[f.category]} · «ٱلْمَغْضُوبِ» و«ٱلضَّآلِّينَ»</p>
                  <div className="flex gap-2 mt-2"><Chip tone="rose">ثقة {ar(Math.round(f.confidence * 100))}٪</Chip><Chip tone="amber">حاجة تعلمية: مخرج الضاد</Chip></div>
                </div>
                <ArrowLeft size={18} className="text-[var(--color-ink-3)] mt-1" />
              </div>
            </Card>
          ))}
          {demo.filter((f) => f.uncertain).length > 0 && <p className="text-xs text-[var(--color-ink-3)] mt-3 flex items-center gap-1.5"><Target size={13} /> {ar(demo.filter((f) => f.uncertain).length)} ملاحظات توضيحية بثقة منخفضة لا تُبنى عليها.</p>}
        </Section>
      )}

      <Section title="نقطة بدايتك">
        <Card className="flex items-center gap-3">
          <Compass size={22} className="text-[var(--color-brand)] dark:text-[#9CCDB9]" />
          <div className="flex-1"><p className="font-medium text-sm">المرحلة {ar(state.profile.stage + 1)}: {STAGES[state.profile.stage]}</p><p className="text-xs text-[var(--color-ink-3)]">{demo.length ? 'نبدأ من مسار المخارج — درس «مخرج الضاد»، ثم مقارنة ض/ظ، ثم تطبيق في كلمات جديدة.' : real.length ? 'نبدأ بالكلمات التي لم تصل واضحة، ثم مسار المخارج.' : 'تلاوة سليمة الكلمات؛ ننتقل إلى مسار المخارج والصفات.'}</p></div>
        </Card>
      </Section>

      <Section title={`خطتك اليومية · ${ar(state.profile.dailyMinutes)} دقائق`}>
        <Card>
          <ul className="divide-y divide-[var(--color-line)]">
            {session.items.map((it) => <li key={it.title} className="py-2.5 flex items-center gap-3 text-sm"><CalendarDays size={15} className="text-[var(--color-ink-3)]" /><span className="flex-1">{it.title}</span><span className="text-xs text-[var(--color-ink-3)] tabular">{ar(it.minutes)} د</span></li>)}
          </ul>
        </Card>
      </Section>

      <div className="px-6 py-8 flex flex-col gap-2">
        <button className="btn btn-primary w-full" onClick={() => nav('/home')}>ابدأ رحلتي</button>
        <button className="btn btn-ghost w-full text-sm" onClick={() => nav('/assessment', { replace: true })}><Repeat size={15} /> أعد التلاوة</button>
      </div>
    </div>
  )
}
