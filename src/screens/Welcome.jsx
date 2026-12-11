import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { Moon, Sun } from 'lucide-react'
import { Wordmark } from '../components/Brand.jsx'
import { useTheme } from '../hooks/useTheme.js'
import { cx } from '../lib/format.js'

// ثلاثة مشاهد قصيرة: من هو ماهر، كيف يسمع، كيف يصحّح. النص القرآني من مصحف المدينة (Tanzil) كما هو.
const AYAH = ['ٱلْحَمْدُ', 'لِلَّهِ', 'رَبِّ', 'ٱلْعَٰلَمِينَ']
const HADITH = '«الماهرُ بالقرآنِ مع السَّفَرَةِ الكرامِ البَرَرَةِ، والذي يقرأُ القرآنَ ويَتَتَعْتَعُ فيه وهو عليه شاقٌّ له أجرانِ»'

function ActOne() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center px-8">
      <div className="wm-in"><Wordmark size="lg" /></div>
      <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .7, duration: .5 }} className="mt-10 text-2xl font-semibold leading-snug">معلّمك الشخصي<br />لإتقان تلاوة القرآن</motion.h1>
      <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .9, duration: .5 }} className="mt-4 text-[15px] text-[var(--color-ink-2)] leading-relaxed">ليس تطبيقاً آخر لقراءة القرآن. ماهر يسمعك، ويتتبّع كلماتك على صفحة المصحف، ويرافقك حرفاً حرفاً.</motion.p>
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.15, duration: .5 }} className="mt-10 card p-5 text-right w-full">
        <p className="quran text-[1.1rem] leading-[2] text-[var(--color-brand)] dark:text-[#9CCDB9]">{HADITH}</p>
        <p className="text-xs text-[var(--color-ink-3)] mt-2">رواه مسلم — ومنه اسم التطبيق</p>
      </motion.div>
    </div>
  )
}

/** يسمعك: الكلمات تُضاء واحدة واحدة كما يحدث في المتابعة الحقيقية */
function ActTwo() {
  const [k, setK] = useState(-1)
  const reduce = useReducedMotion()
  useEffect(() => {
    if (reduce) { setK(AYAH.length); return }
    let i = -1
    const id = setInterval(() => { i += 1; setK(i); if (i >= AYAH.length + 1) { i = -1; setK(-1) } }, 650)
    return () => clearInterval(id)
  }, [reduce])
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center px-8">
      <p className="eyebrow">١ · يسمعك</p>
      <h2 className="mt-2 text-2xl font-semibold leading-snug">اقرأ، وماهر يتتبّع<br />كلمة كلمة على الصفحة</h2>
      <div className="mt-8 w-full card p-6 pattern relative overflow-hidden">
        <p className="quran text-[1.7rem] leading-[2.1]" dir="rtl">
          {AYAH.map((w, i) => <span key={i} className={cx('welcome-word', i === k && 'lit', i < k && 'said')}>{w}</span>)}
          <span className="ayah-end">٢</span>
        </p>
        <div className="mt-4 flex items-center justify-center gap-1 h-6">
          {Array.from({ length: 14 }, (_, i) => <span key={i} className="wave-bar h-full" style={{ animationDelay: `${(i % 7) * 90}ms`, opacity: k >= 0 && k <= AYAH.length ? 1 : .25 }} />)}
        </div>
      </div>
      <p className="mt-6 text-sm text-[var(--color-ink-2)] leading-relaxed">متابعة لحظية، وتسميع والآيات مخفية تنكشف كلما أصبت. صوتك يُعالَج ولا يُحفظ.</p>
    </div>
  )
}

/** يصحّح: كلمة عليها ملاحظة حركة، كما تظهر في التطبيق فعلاً */
function ActThree() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center px-8">
      <p className="eyebrow">٢ · يصحّح</p>
      <h2 className="mt-2 text-2xl font-semibold leading-snug">ويشير إلى الكلمة<br />التي اختلفت حركتها</h2>
      <div className="mt-8 w-full card p-6 pattern text-right">
        <p className="quran text-[1.7rem] leading-[2.1]" dir="rtl">
          <span className="welcome-word said">ٱلْحَمْدُ</span> <span className="welcome-word said">لِلَّهِ</span> <span className="welcome-word said welcome-haraka">رَبِّ</span> <span className="welcome-word said">ٱلْعَٰلَمِينَ</span><span className="ayah-end">٢</span>
        </p>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .5, duration: .45 }} className="mt-4 rounded-2xl border border-[var(--color-line)] bg-[var(--color-surface)] p-3 text-right">
          <p className="text-[11px] font-semibold flex items-center gap-2"><span className="chip chip-gold !text-[10px]">فحص الحركات · تقديري</span></p>
          <p className="text-[12.5px] mt-2 leading-relaxed">حرف «ب»: في المصحف كسرة وسُمعت فتحة</p>
          <p className="text-[10.5px] text-[var(--color-ink-3)] mt-1">يُقارَن ما سُمع بحركات المصحف، آيةً بعد آية. الحكم على المخارج والتجويد يبقى للمعلّم.</p>
        </motion.div>
      </div>
      <p className="mt-6 text-sm text-[var(--color-ink-2)] leading-relaxed">مصحف المدينة بخطّه الأصلي، وتفسير وقصص للتدبّر، وسجلّ حفظ يلوّن كل كلمة بقدر تمكّنك منها.</p>
    </div>
  )
}

const ACTS = [ActOne, ActTwo, ActThree]

export default function Welcome() {
  const nav = useNavigate()
  const [theme, setTheme] = useTheme()
  const [act, setAct] = useState(0)
  const [dir, setDir] = useState(1)
  const reduce = useReducedMotion()
  const go = (n) => { if (n < 0 || n >= ACTS.length) return; setDir(n > act ? 1 : -1); setAct(n) }
  const Act = ACTS[act]
  const last = act === ACTS.length - 1
  return (
    <div className="flex-1 flex flex-col relative pattern paper overflow-hidden">
      <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className="absolute top-5 left-5 z-10 w-10 h-10 rounded-full grid place-items-center card" aria-label="الوضع الليلي">{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
      {act > 0 && <button onClick={() => nav('/onboarding')} className="absolute top-6 right-5 z-10 text-xs text-[var(--color-ink-3)]">تخطّ</button>}

      <div className="flex-1 relative min-h-0">
        <AnimatePresence mode="wait" custom={dir} initial={false}>
          <motion.div key={act} custom={dir} className="absolute inset-0 flex flex-col"
            initial={reduce ? { opacity: 0 } : { opacity: 0, x: dir * -40 }} animate={{ opacity: 1, x: 0 }} exit={reduce ? { opacity: 0 } : { opacity: 0, x: dir * 40 }}
            transition={{ duration: .32, ease: [.22, .8, .36, 1] }}
            drag={reduce ? false : 'x'} dragConstraints={{ left: 0, right: 0 }} dragElastic={.18}
            onDragEnd={(_, info) => { if (info.offset.x > 70) go(act + 1); else if (info.offset.x < -70) go(act - 1) }}>
            <Act />
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="px-6 pb-10 pt-2 flex flex-col gap-3">
        <div className="flex items-center justify-center gap-1.5 mb-1">
          {ACTS.map((_, i) => <button key={i} onClick={() => go(i)} aria-label={`المشهد ${i + 1}`} className={cx('h-1.5 rounded-full transition-all duration-300', i === act ? 'w-6 bg-[var(--color-gold)]' : 'w-1.5 bg-[var(--color-line)]')} />)}
        </div>
        <button className="btn btn-primary w-full text-[15px]" onClick={() => (last ? nav('/onboarding') : go(act + 1))}>{last ? 'ابدأ رحلتك' : 'التالي'}</button>
        {act === 0 ? <button className="btn btn-ghost w-full text-sm" onClick={() => nav('/onboarding?skip=1')}>لدي حساب</button> : <button className="btn btn-ghost w-full text-sm" onClick={() => go(act - 1)}>السابق</button>}
      </div>
    </div>
  )
}
