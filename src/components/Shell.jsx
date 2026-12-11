import React from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { IconHome, IconMushaf, IconAcademy, IconMastery, IconMic, IconStop } from './icons.jsx'
import { useMicBus } from '../lib/micBus.js'
import { cx } from '../lib/format.js'

const TABS = [
  { to: '/home', label: 'الرئيسية', icon: IconHome },
  { to: '/quran', label: 'المصحف', icon: IconMushaf },
  { to: '/coach', label: 'صحّح تلاوتك', icon: IconMic, center: true },
  { to: '/academy', label: 'الأكاديمية', icon: IconAcademy },
  { to: '/mastery', label: 'إتقاني', icon: IconMastery },
]

export function Frame({ children }) {
  return (
    <div className="min-h-full sm:py-6 sm:grid sm:place-items-center">
      <div className="relative w-full sm:w-[414px] sm:h-[860px] sm:max-h-[calc(100vh-48px)] h-[100dvh] bg-[var(--color-bg)] sm:rounded-[44px] sm:shadow-[0_30px_80px_-30px_rgba(14,33,27,.5)] sm:ring-8 sm:ring-[#1a1f1c] overflow-hidden flex flex-col">
        {children}
      </div>
    </div>
  )
}

export function BottomNav() {
  const loc = useLocation()
  const nav = useNavigate()
  const mic = useMicBus()
  const listening = mic.status === 'listening'
  return (
    <nav className="absolute bottom-0 inset-x-0 z-30 safe-b">
      <div className="mx-3 mb-3 rounded-[26px] bg-[var(--color-surface)]/92 backdrop-blur-xl border border-[var(--color-line)] shadow-[0_10px_30px_-12px_rgba(14,33,27,.35)] grid grid-cols-5 items-end px-1 h-[68px]">
        {TABS.map((t) => {
          const Icon = t.icon
          const active = loc.pathname.startsWith(t.to)
          if (t.center) return (
            <div key={t.to} className="relative flex justify-center">
              <button onClick={() => (mic.handler ? mic.handler() : nav(t.to))} aria-label={mic.handler ? mic.label : t.label} className={cx('-translate-y-6 w-16 h-16 rounded-full grid place-items-center text-white transition active:scale-95 ring-[6px] ring-[var(--color-bg)]', listening ? 'bg-[var(--color-rose)] shadow-[0_14px_30px_-10px_rgba(180,101,91,.8)]' : 'bg-[radial-gradient(circle_at_30%_25%,#3F7A64,#234D3E_60%,#1B3D31)] shadow-[0_14px_30px_-10px_rgba(35,77,62,.75)]')}>
                {listening ? <span className="absolute inset-0 rounded-full border-2 border-[var(--color-rose)]" style={{ animation: 'pulse-ring 1.4s ease-out infinite' }} /> : <span className="absolute inset-[-3px] rounded-full border border-[var(--color-gold)]/70" />}
                {listening ? <IconStop size={22} fill="currentColor" /> : <Icon size={26} />}
              </button>
              {mic.handler && <span className="absolute -bottom-0.5 text-[9.5px] font-medium text-[var(--color-ink-3)] whitespace-nowrap">{listening ? 'إنهاء' : mic.label}</span>}
            </div>
          )
          return (
            <NavLink key={t.to} to={t.to} className={cx('flex flex-col items-center justify-center gap-1 h-full pb-2 text-[10.5px] font-medium transition', active ? 'text-[var(--color-brand)] dark:text-[#9CCDB9]' : 'text-[var(--color-ink-3)]')}>
              <Icon size={22} strokeWidth={active ? 2.1 : 1.7} />
              <span>{t.label}</span>
              {active && <span className="absolute bottom-1.5 w-1 h-1 rounded-full bg-[var(--color-gold)]" />}
            </NavLink>
          )
        })}
      </div>
    </nav>
  )
}

export function Page({ children, nav = true, className, pad = true }) {
  return (
    <>
      <main className={cx('flex-1 overflow-y-auto no-scrollbar', nav && (pad ? 'pb-32' : 'pb-24'), className)}>{children}</main>
      {nav && <BottomNav />}
    </>
  )
}
