import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, Mic, ShieldCheck } from 'lucide-react'
import { LEVELS, GOALS } from '../data/skills.js'
import { useStore } from '../store/useStore.js'
import { ar, cx } from '../lib/format.js'
import { Back } from '../components/ui.jsx'

const STEPS = ['المستوى', 'الهدف', 'الوقت', 'الخصوصية']

export default function Onboarding() {
  const nav = useNavigate()
  const setProfile = useStore((s) => s.setProfile)
  const setConsent = useStore((s) => s.setConsent)
  const [step, setStep] = useState(0)
  const [level, setLevel] = useState(null)
  const [goals, setGoals] = useState([])
  const [minutes, setMinutes] = useState(10)
  const [name, setName] = useState('')
  const [mic, setMic] = useState(true)
  const [retain, setRetain] = useState('session')

  const next = () => {
    if (step < 3) { setStep(step + 1); return }
    const lv = LEVELS.find((l) => l.id === level)
    setProfile({ name: name.trim() || 'يا صديقي', level, goals, dailyMinutes: minutes, onboarded: true, stage: lv?.stage ?? 1 })
    setConsent({ mic, retain })
    nav('/assessment')
  }
  const canNext = step === 0 ? !!level : step === 1 ? goals.length > 0 : true

  return (
    <div className="flex-1 flex flex-col">
      <div className="px-4 pt-3 flex items-center gap-2">
        <Back to={step ? undefined : '/welcome'} />
        <div className="flex-1 flex gap-1.5">
          {STEPS.map((s, i) => <span key={s} className={cx('h-1.5 flex-1 rounded-full transition-all', i <= step ? 'bg-[var(--color-brand)]' : 'bg-[var(--color-line)]')} />)}
        </div>
        <span className="text-xs text-[var(--color-ink-3)] w-10 text-left tabular">{ar(step + 1)}/{ar(4)}</span>
      </div>

      <div className="flex-1 overflow-y-auto px-6 pt-8 pb-6" key={step}>
        {step === 0 && (
          <div className="stagger">
            <p className="eyebrow">أين أنت الآن؟</p>
            <h1 className="text-2xl font-semibold mt-1 leading-snug">كيف تصف قراءتك للقرآن اليوم؟</h1>
            <p className="text-sm text-[var(--color-ink-2)] mt-2">لا توجد إجابة ناقصة. كلٌّ يبدأ من حيث هو، والأجر مع الجهد.</p>
            <div className="mt-6 flex flex-col gap-3">
              {LEVELS.map((l) => (
                <button key={l.id} onClick={() => setLevel(l.id)} className={cx('card text-right p-4 flex items-center gap-3 transition', level === l.id && 'ring-2 ring-[var(--color-brand)] border-transparent')}>
                  <span className={cx('w-6 h-6 rounded-full border grid place-items-center shrink-0', level === l.id ? 'bg-[var(--color-brand)] border-[var(--color-brand)] text-white' : 'border-[var(--color-line)]')}>{level === l.id && <Check size={14} />}</span>
                  <span><span className="block font-medium text-[15px]">{l.label}</span><span className="block text-xs text-[var(--color-ink-3)] mt-0.5">{l.sub}</span></span>
                </button>
              ))}
            </div>
          </div>
        )}
        {step === 1 && (
          <div className="stagger">
            <p className="eyebrow">هدفك الشخصي</p>
            <h1 className="text-2xl font-semibold mt-1 leading-snug">ما الذي تريد أن تصل إليه؟</h1>
            <p className="text-sm text-[var(--color-ink-2)] mt-2">اختر ما يناسبك، يمكنك اختيار أكثر من هدف.</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {GOALS.map((g) => { const on = goals.includes(g.id); return <button key={g.id} onClick={() => setGoals(on ? goals.filter((x) => x !== g.id) : [...goals, g.id])} className={cx('chip text-sm py-2 px-4', on && 'chip-brand ring-2 ring-[var(--color-brand)]/20')}>{on && <Check size={14} />}{g.label}</button> })}
            </div>
            <label className="block mt-8 text-sm font-medium">بماذا نناديك؟ <span className="text-[var(--color-ink-3)] font-normal">(اختياري)</span></label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="اسمك" className="mt-2 w-full card px-4 py-3 outline-none focus:ring-2 ring-[var(--color-brand)]/30 bg-[var(--color-surface)]" />
          </div>
        )}
        {step === 2 && (
          <div className="stagger">
            <p className="eyebrow">وقتك اليومي</p>
            <h1 className="text-2xl font-semibold mt-1 leading-snug">كم دقيقة تستطيع أن تمنحها لتلاوتك كل يوم؟</h1>
            <p className="text-sm text-[var(--color-ink-2)] mt-2">القليل الدائم خير من الكثير المنقطع. سنبني جلستك اليومية على هذا الوقت.</p>
            <div className="mt-8 grid grid-cols-4 gap-3">
              {[5, 10, 15, 20].map((m) => (
                <button key={m} onClick={() => setMinutes(m)} className={cx('card py-5 flex flex-col items-center transition', minutes === m && 'ring-2 ring-[var(--color-brand)] border-transparent bg-[color-mix(in_oklab,var(--color-brand)_8%,var(--color-surface))]')}>
                  <span className="text-2xl font-semibold tabular">{ar(m)}</span><span className="text-[11px] text-[var(--color-ink-3)]">دقيقة</span>
                </button>
              ))}
            </div>
            <div className="mt-8 card-brand p-5">
              <p className="text-sm opacity-80">جلستك النموذجية في {ar(minutes)} دقائق</p>
              <ul className="mt-3 text-sm space-y-1.5">
                <li>• درس مصغّر واحد</li><li>• تمرين نطق مركّز</li>{minutes >= 10 && <li>• تلاوة قصيرة مع تصحيح</li>}{minutes >= 15 && <li>• مراجعة مهارة سابقة</li>}{minutes >= 20 && <li>• تقييم إتقان عملي</li>}
              </ul>
            </div>
          </div>
        )}
        {step === 3 && (
          <div className="stagger">
            <p className="eyebrow">الخصوصية والإذن</p>
            <h1 className="text-2xl font-semibold mt-1 leading-snug">صوتك لك</h1>
            <p className="text-sm text-[var(--color-ink-2)] mt-2">يحتاج ماهر إلى الميكروفون ليسمع تلاوتك. ملفك خاص افتراضياً، ولا تُشارك تسجيلاتك مع أي معلّم ولا تُستخدم لتدريب نماذج دون إذن صريح منك.</p>
            <div className="mt-6 card p-4 flex items-start gap-3">
              <span className="w-10 h-10 rounded-xl bg-[var(--color-sage-100)] dark:bg-[rgba(120,153,135,.2)] grid place-items-center text-[var(--color-brand)] dark:text-[#9CCDB9] shrink-0"><Mic size={18} /></span>
              <div className="flex-1"><p className="font-medium text-sm">السماح بالتسجيل الصوتي</p><p className="text-xs text-[var(--color-ink-3)] mt-0.5">سيطلب المتصفح إذن الميكروفون عند أول تسجيل.</p></div>
              <button onClick={() => setMic(!mic)} className={cx('w-11 h-6 rounded-full relative transition', mic ? 'bg-[var(--color-brand)]' : 'bg-[var(--color-line)]')}><span className={cx('absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all', mic ? 'right-0.5' : 'right-[22px]')} /></button>
            </div>
            <div className="mt-3 card p-4">
              <div className="flex items-center gap-3"><span className="w-10 h-10 rounded-xl bg-[var(--color-sage-100)] dark:bg-[rgba(120,153,135,.2)] grid place-items-center text-[var(--color-brand)] dark:text-[#9CCDB9] shrink-0"><ShieldCheck size={18} /></span><p className="font-medium text-sm">الاحتفاظ بالتسجيلات</p></div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                {[['session', 'الجلسة فقط'], ['week', 'أسبوع'], ['keep', 'حتى أحذفها']].map(([v, l]) => <button key={v} onClick={() => setRetain(v)} className={cx('py-2 rounded-xl border transition', retain === v ? 'bg-[var(--color-brand)] text-white border-transparent' : 'border-[var(--color-line)]')}>{l}</button>)}
              </div>
            </div>
            <p className="text-[11px] text-[var(--color-ink-3)] mt-4 leading-relaxed">يمكنك تغيير هذه الخيارات وحذف تسجيلاتك في أي وقت من الإعدادات. المراجعة البشرية اختيارية وتتطلب موافقتك لكل تسجيل.</p>
          </div>
        )}
      </div>

      <div className="px-6 pb-8 pt-2">
        <button disabled={!canNext} onClick={next} className="btn btn-primary w-full text-[15px]">{step === 3 ? 'إلى التقييم التشخيصي' : 'متابعة'}</button>
      </div>
    </div>
  )
}
