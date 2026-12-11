import React from 'react'
import { Ear, ShieldCheck } from 'lucide-react'
import { useStore } from '../store/useStore.js'
import { useAsrStatus } from '../lib/asrStatus.js'

/** إشعار موافقة لمرة واحدة قبل أول استخدام للتعرّف الصوتي عبر محرك المتصفح */
export default function SpeechConsent({ onDecided }) {
  const setConsent = useStore((s) => s.setConsent)
  const asr = useAsrStatus()
  const decide = (v) => { setConsent({ speech: v }); onDecided?.(v) }
  return (
    <div className="card p-4 rise">
      <div className="flex items-start gap-3">
        <span className="w-10 h-10 rounded-xl bg-[var(--color-sage-100)] dark:bg-[rgba(120,153,135,.2)] grid place-items-center text-[var(--color-brand)] dark:text-[#9CCDB9] shrink-0"><Ear size={18} /></span>
        <div className="flex-1">
          <p className="font-semibold text-sm">التتبع المباشر لكلماتك</p>
          <p className="text-xs text-[var(--color-ink-2)] mt-1 leading-relaxed">{asr.ok ? 'ليتبع ماهر تلاوتك كلمةً كلمة، يُرسل صوتك أثناء القراءة إلى خادم ماهر حيث يعمل محرك تعرّف مخصّص لتلاوة القرآن، ويعود النص فقط. لا يُحفظ الصوت ولا يُستخدم لأي غرض آخر.' : 'ليتبع ماهر تلاوتك كلمةً كلمة، يستخدم محرك التعرّف على الكلام في متصفحك (Apple في Safari، Google في Chrome)؛ قد يُرسل المتصفح الصوت إلى خوادم مزوّده لمعالجته.'}</p>
          <p className="text-[11px] text-[var(--color-ink-3)] mt-1.5 flex items-center gap-1"><ShieldCheck size={12} /> يمكنك إيقافه في أي وقت من الإعدادات.</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 mt-3">
        <button className="btn btn-primary text-sm" onClick={() => decide(true)}>موافق — فعّل التتبع</button>
        <button className="btn btn-ghost text-sm" onClick={() => decide(false)}>بدون تتبع</button>
      </div>
    </div>
  )
}
