import React, { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence, useReducedMotion, useDragControls } from 'framer-motion'
import { ar } from '../lib/format.js'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { cx } from '../lib/format.js'

export const Back = ({ to, className }) => {
  const nav = useNavigate()
  return (
    <button aria-label="رجوع" onClick={() => (to ? nav(to) : nav(-1))} className={cx('w-10 h-10 rounded-full grid place-items-center hover:bg-[var(--color-surface-2)] transition', className)}>
      <ChevronRight size={22} />
    </button>
  )
}

export const TopBar = ({ title, sub, back = true, to, right, transparent }) => (
  <header className={cx('sticky top-0 z-20 px-3 pt-3 pb-2 flex items-center gap-1', !transparent && 'bg-[var(--color-bg)]/85 backdrop-blur-md')}>
    {back ? <Back to={to} /> : <span className="w-2" />}
    <div className="flex-1 min-w-0">
      {title && <h1 className="text-[17px] font-semibold leading-tight truncate">{title}</h1>}
      {sub && <p className="text-xs text-[var(--color-ink-3)] truncate">{sub}</p>}
    </div>
    {right}
  </header>
)

export const Section = ({ title, action, onAction, children, className }) => (
  <section className={cx('px-5 mt-7', className)}>
    {(title || action) && (
      <div className="flex items-baseline justify-between mb-3">
        {title && <h2 className="text-[15px] font-semibold">{title}</h2>}
        {action && <button onClick={onAction} className="text-xs font-medium text-[var(--color-brand)] flex items-center gap-0.5">{action}<ChevronLeft size={14} /></button>}
      </div>
    )}
    {children}
  </section>
)

export const Card = ({ className, children, onClick, as: Tag = 'div' }) => (
  <Tag onClick={onClick} className={cx('card p-4', onClick && 'cursor-pointer active:scale-[.99] transition', className)}>{children}</Tag>
)

export const Demo = ({ children = 'بيانات تجريبية', className }) => <span className={cx('demo-tag', className)}>{children}</span>

export const Chip = ({ tone = '', children, className, onClick, active }) => (
  <span onClick={onClick} className={cx('chip', tone && `chip-${tone}`, active && 'ring-2 ring-[var(--color-brand)]/30', onClick && 'cursor-pointer', className)}>{children}</span>
)

export const Ring = ({ value = 0, size = 56, stroke = 5, tone = 'var(--color-brand)', children, track = 'var(--color-line)' }) => {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={tone} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0, Math.min(1, value)))} style={{ transition: 'stroke-dashoffset 1s var(--ease-out-soft)' }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  )
}

export const Bar = ({ value, tone = 'var(--color-brand)', h = 6, className }) => (
  <div className={cx('w-full rounded-full overflow-hidden bg-[var(--color-line)]', className)} style={{ height: h }}>
    <div className="h-full rounded-full" style={{ width: `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`, background: tone, transition: 'width .9s var(--ease-out-soft)' }} />
  </div>
)

export const Sheet = ({ open, onClose, title, children, tall }) => {
  const reduce = useReducedMotion()
  const [dragging, setDragging] = useState(false)
  const controls = useDragControls()
  return (
    <AnimatePresence>
      {open && (
        <div className="absolute inset-0 z-40" role="dialog" aria-modal="true">
          <motion.div className="absolute inset-0 bg-[#0E211B]/45" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .25 }} onClick={onClose} />
          <motion.div
            className={cx('absolute inset-x-0 bottom-0 rounded-t-[28px] bg-[var(--color-surface)] shadow-[0_-18px_50px_-20px_rgba(14,33,27,.55)] flex flex-col', tall ? 'max-h-[92%]' : 'max-h-[80%]', dragging && 'sheet-dragging')}
            initial={reduce ? { opacity: 0 } : { y: '100%' }} animate={reduce ? { opacity: 1 } : { y: 0 }} exit={reduce ? { opacity: 0 } : { y: '100%' }}
            transition={{ type: 'spring', stiffness: 420, damping: 38, mass: .9 }}
            drag="y" dragControls={controls} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: .6 }}
            onDragStart={() => setDragging(true)}
            onDragEnd={(_, info) => { setDragging(false); if (info.offset.y > 90 || info.velocity.y > 600) onClose?.() }}
          >
            {/* المقبض والعنوان هما منطقة السحب؛ المحتوى يتمرّر بحرّية */}
            <div className="pt-2 pb-1 grid place-items-center cursor-grab" style={{ touchAction: 'none' }} onPointerDown={(e) => controls.start(e)}><span className="sheet-grab" /></div>
            {title && (
              <div className="flex items-center px-5 pb-2" style={{ touchAction: 'none' }} onPointerDown={(e) => controls.start(e)}>
                <h3 className="flex-1 font-semibold text-[15px]">{title}</h3>
                <button onClick={onClose} aria-label="إغلاق" className="w-8 h-8 grid place-items-center rounded-full hover:bg-[var(--color-surface-2)]"><X size={18} /></button>
              </div>
            )}
            <div className="overflow-y-auto px-5 pb-8 safe-b">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

/** رقم يُعدّ تصاعدياً من الصفر عند ظهوره (بالأرقام العربية) */
export const Num = ({ v = 0, ms = 700, className }) => {
  const [n, setN] = useState(0)
  const raf = useRef(0)
  useEffect(() => {
    const target = Number(v) || 0
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setN(target); return }
    const t0 = performance.now()
    const tick = (t) => { const k = Math.min(1, (t - t0) / ms); const e = 1 - Math.pow(1 - k, 3); setN(Math.round(target * e)); if (k < 1) raf.current = requestAnimationFrame(tick) }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [v, ms])
  return <span className={cx('tabular', className)}>{ar(n)}</span>
}

export const Empty = ({ icon, title, text }) => (
  <div className="text-center py-10 px-6">
    <div className="mx-auto w-14 h-14 rounded-2xl bg-[var(--color-surface-2)] grid place-items-center text-2xl mb-3">{icon}</div>
    <p className="font-semibold">{title}</p>
    {text && <p className="text-sm text-[var(--color-ink-3)] mt-1">{text}</p>}
  </div>
)

export const Pill = ({ tone = 'brand', children }) => <span className={cx('chip', `chip-${tone}`)}>{children}</span>

export const StateChip = ({ state }) => {
  const map = { unassessed: ['', 'لم تُقيَّم بعد'], notStarted: ['', 'لم تبدأ'], learning: ['sage', 'قيد التعلم'], needsPractice: ['amber', 'تحتاج إلى تدريب'], reinforcing: ['gold', 'قيد التثبيت'], aiMastery: ['brand', 'إتقان آلي مبدئي'], humanMastery: ['brand', 'إتقان مؤكد بشرياً ✓'], review: ['rose', 'تحتاج إلى مراجعة'] }
  const [tone, label] = map[state] || map.unassessed
  return <Chip tone={tone}>{label}</Chip>
}

export const Stagger = ({ children, className }) => <div className={cx('stagger', className)}>{children}</div>
