import React, { useEffect, useRef } from 'react'
import RecordPanel from './RecordPanel.jsx'
import { useSpeech } from '../hooks/useSpeech.js'

/** تسجيل كلمة واحدة مع التعرّف الصوتي: onDone(blobUrl, heardText|null) — null يعني لا دليل سمعي */
export default function WordRecorder({ onDone, hint, compact }) {
  const sp = useSpeech()
  const heard = useRef(''), stopP = useRef(null)
  useEffect(() => { heard.current = sp.heard }, [sp.heard])
  return (
    <RecordPanel
      compact={compact}
      hint={hint}
      onPress={() => sp.start()}
      onStopPress={() => { stopP.current = sp.stop() }}
      onDone={(b) => { if (b === undefined) return; if (b === null || !sp.supported) { onDone(b, null); return } (stopP.current || sp.stop()).then(() => setTimeout(() => onDone(b, heard.current), 150)) }}
      below={sp.supported && sp.state === 'listening' ? <p className="heard-strip text-[11px] text-[var(--color-ink-3)] max-w-[260px]">{sp.heard ? `سمعنا: ${sp.heard}` : 'يستمع…'}</p> : null}
    />
  )
}
