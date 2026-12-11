import React from 'react'
import { Ear, EarOff, AlertCircle } from 'lucide-react'
import { Chip } from './ui.jsx'
import { SPEECH_ERRORS } from '../hooks/useSpeech.js'
import { ar } from '../lib/format.js'

/** شريط حالة التتبع المباشر: ماذا يسمع المحرك الآن، وكم كلمة طابقت النص */
export default function LiveStrip({ live, consent = true }) {
  const { speech, live: L, tokens } = live
  if (!speech.supported) return <Row icon={EarOff} tone="amber" text="التتبع المباشر غير متاح في هذا المتصفح — لن نحكم على ما لم نسمعه" />
  if (consent === false) return <Row icon={EarOff} text="التتبع المباشر متوقف من الإعدادات" />
  if (speech.state === 'error') return <Row icon={AlertCircle} tone="rose" text={SPEECH_ERRORS[speech.error] || 'توقف التعرّف على الكلام'} />
  if (speech.state === 'idle') return <Row icon={Ear} text="تتبع مباشر لكلماتك — ابدأ التسجيل" />
  const done = speech.state === 'stopped'
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2 text-xs">
        <Chip tone={done ? 'sage' : 'brand'} className="!text-[10px]"><Ear size={12} /> {done ? 'انتهى الاستماع' : 'يستمع الآن'} · {ar(L.matched + L.near)}/{ar(L.total)} كلمة</Chip>
        {L.extra > 0 && <Chip tone="amber" className="!text-[10px]">{ar(L.extra)} كلمات خارج النص</Chip>}
      </div>
      <p className="heard-strip text-[11px] text-[var(--color-ink-3)]">{tokens.length ? `سمعنا: ${tokens.slice(-10).join(' ')}` : 'بانتظار صوتك…'}</p>
    </div>
  )
}

const Row = ({ icon: Icon, tone, text }) => <div className="flex items-center gap-2 text-xs"><Chip tone={tone || ''} className="!text-[10px]"><Icon size={12} /> {text}</Chip></div>
