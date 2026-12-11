import React, { useEffect, useState } from 'react'
import { Mic, Square, RotateCcw, Play, AlertCircle } from 'lucide-react'
import Waveform from './Waveform.jsx'
import { useRecorder } from '../hooks/useRecorder.js'
import { ar, cx } from '../lib/format.js'
import { play, stop } from '../lib/quran.js'

/** لوحة التسجيل الحقيقي (MediaRecorder). onPress/onStopPress يُستدعيان داخل حدث النقر نفسه (شرط iOS لبدء التعرّف على الكلام). */
export default function RecordPanel({ onDone, onRecordingChange, onPress, onStopPress, hint = 'اضغط للبدء ثم اقرأ بتؤدة', compact, below, stopSignal }) {
  const r = useRecorder()
  const [playing, setPlaying] = useState(false)
  useEffect(() => { onRecordingChange?.(r.state === 'recording') }, [r.state])
  useEffect(() => { if (r.state === 'done') onDone?.(r.blobUrl) }, [r.state])
  useEffect(() => { if (stopSignal && r.state === 'recording') r.stop() }, [stopSignal])
  const replay = () => { if (playing) { stop(); setPlaying(false); return } setPlaying(true); play(r.blobUrl, { onEnd: () => setPlaying(false) }) }

  return (
    <div className={cx('flex flex-col items-center', compact ? 'gap-3' : 'gap-5')}>
      <Waveform levels={r.levels} active={r.state === 'recording'} height={compact ? 44 : 64} tone={r.state === 'recording' ? 'var(--color-gold)' : 'var(--color-sage)'} />
      <div className="flex items-center gap-5">
        {r.state === 'done' && <button onClick={r.reset} className="w-12 h-12 rounded-full card grid place-items-center" aria-label="إعادة التسجيل"><RotateCcw size={18} /></button>}
        {r.state === 'recording' ? (
          <button onClick={() => { onStopPress?.(); r.stop() }} aria-label="إيقاف" className="relative w-20 h-20 rounded-full grid place-items-center text-white bg-[var(--color-rose)] shadow-[0_14px_30px_-10px_rgba(180,101,91,.7)] active:scale-95 transition">
            <span className="absolute inset-0 rounded-full border-2 border-[var(--color-rose)]" style={{ animation: 'pulse-ring 1.4s ease-out infinite' }} />
            <Square size={26} fill="currentColor" />
          </button>
        ) : r.state === 'done' ? (
          <button onClick={replay} aria-label="استماع لتسجيلك" className="w-20 h-20 rounded-full grid place-items-center btn-gold shadow-[0_14px_30px_-10px_rgba(197,180,134,.8)]">{playing ? <Square size={22} fill="currentColor" /> : <Play size={28} className="translate-x-[2px]" />}</button>
        ) : (
          <button onClick={() => { onPress?.(); r.start() }} disabled={r.state === 'requesting'} aria-label="ابدأ التسجيل" className="relative w-20 h-20 rounded-full grid place-items-center text-[var(--color-brand-ink)] bg-[radial-gradient(circle_at_30%_25%,#3F7A64,#234D3E_60%,#1B3D31)] shadow-[0_14px_30px_-10px_rgba(35,77,62,.75)] active:scale-95 transition">
            <span className="absolute inset-[-4px] rounded-full border border-[var(--color-gold)]/70" />
            <Mic size={30} />
          </button>
        )}
        {r.state === 'done' && <span className="w-12" />}
      </div>
      {below}
      <p className="text-xs text-[var(--color-ink-3)] tabular">
        {r.state === 'recording' ? `جارٍ التسجيل · ${ar(Math.floor(r.seconds / 60))}:${ar(String(r.seconds % 60).padStart(2, '0'))}` : r.state === 'done' ? 'تم التسجيل — استمع إلى نفسك أو أعد' : r.state === 'requesting' ? 'بانتظار إذن الميكروفون…' : hint}
      </p>
      {(r.state === 'denied' || r.state === 'unsupported') && (
        <div className="flex items-start gap-2 text-xs card p-3 text-[var(--color-ink-2)] max-w-xs"><AlertCircle size={16} className="shrink-0 text-[var(--color-rose)]" />
          <span>{r.state === 'denied' ? 'لم يُمنح إذن الميكروفون. يمكنك متابعة العرض التوضيحي بدون تسجيل.' : 'المتصفح لا يدعم التسجيل.'} <button className="underline" onClick={() => onDone?.(null)}>متابعة بدون تسجيل</button></span>
        </div>
      )}
    </div>
  )
}
