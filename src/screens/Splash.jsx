import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Wordmark } from '../components/Brand.jsx'
import { useStore } from '../store/useStore.js'

export default function Splash() {
  const nav = useNavigate()
  const onboarded = useStore((s) => s.profile.onboarded)
  useEffect(() => { const t = setTimeout(() => nav(onboarded ? '/home' : '/welcome', { replace: true }), 2200); return () => clearTimeout(t) }, [])
  return (
    <div className="flex-1 relative overflow-hidden bg-[linear-gradient(170deg,#2A5A49_0%,#234D3E_45%,#142E25_100%)] grain">
      <div className="absolute inset-0 pattern opacity-60" style={{ filter: 'invert(1)' }} />
      <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-[var(--color-gold)]/15 blur-3xl" style={{ animation: 'breathe 5s ease-in-out infinite' }} />
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="rise wm-in"><Wordmark size="xl" light /></div>
        <p className="rise text-[var(--color-ivory)]/80 mt-8 text-lg display" style={{ animationDelay: '.5s' }}>اقرأ كما أُنزل</p>
        <div className="absolute bottom-16 flex flex-col items-center gap-3 rise" style={{ animationDelay: '1s' }}>
          <span className="gold-rule w-24" />
          <p className="text-[var(--color-gold-300)] text-[11px] tracking-widest">رحلتك نحو إتقان تلاوة القرآن الكريم</p>
        </div>
      </div>
    </div>
  )
}
