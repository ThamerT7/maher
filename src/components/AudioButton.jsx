import React, { useEffect, useState } from 'react'
import { Play, Pause, Volume2 } from 'lucide-react'
import { play, stop } from '../lib/quran.js'
import { cx } from '../lib/format.js'

export default function AudioButton({ url, label, rate = 1, size = 'md', tone = 'brand', className, onStart }) {
  const [st, setSt] = useState('idle')
  useEffect(() => () => { if (st === 'playing') stop() }, [st])
  const toggle = (e) => {
    e?.stopPropagation()
    if (st === 'playing') { stop(); setSt('idle'); return }
    if (!url) return
    setSt('playing'); onStart && onStart()
    play(url, { rate, onEnd: (err) => setSt(err ? 'error' : 'idle') })
  }
  const dim = size === 'lg' ? 'w-16 h-16' : size === 'sm' ? 'w-8 h-8' : 'w-11 h-11'
  const ic = size === 'lg' ? 26 : size === 'sm' ? 14 : 18
  return (
    <button onClick={toggle} disabled={!url} aria-label={label || 'تشغيل'} className={cx('relative grid place-items-center rounded-full transition active:scale-95', dim, tone === 'brand' ? 'bg-[var(--color-brand)] text-[var(--color-brand-ink)]' : tone === 'gold' ? 'btn-gold' : 'bg-[var(--color-surface-2)] text-[var(--color-ink)]', st === 'error' && 'opacity-50', !url && 'opacity-40', className)}>
      {st === 'playing' && <span className="absolute inset-0 rounded-full border-2 border-current" style={{ animation: 'pulse-ring 1.2s ease-out infinite' }} />}
      {st === 'playing' ? <Pause size={ic} /> : size === 'sm' ? <Volume2 size={ic} /> : <Play size={ic} className="translate-x-[1px]" />}
    </button>
  )
}
