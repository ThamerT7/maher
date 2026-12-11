import React from 'react'
export default function Waveform({ levels, active, tone = 'var(--color-gold)', height = 64 }) {
  return (
    <div className="flex items-center justify-center gap-[3px]" style={{ height }} aria-hidden>
      {levels.map((v, i) => (
        <span key={i} className="w-[4px] rounded-full" style={{ height: `${Math.max(8, v * height)}px`, background: tone, opacity: active ? 0.55 + v * 0.45 : 0.35, transition: 'height .08s linear, opacity .2s' }} />
      ))}
    </div>
  )
}
