import { useCallback, useEffect, useRef, useState } from 'react'
import { acquireMic, releaseMic } from '../lib/mic.js'

/** تسجيل حقيقي عبر MediaRecorder مع تصور حي للموجة. لا يُرسل الصوت لأي خادم؛ يبقى في الذاكرة فقط. */
export function useRecorder() {
  const [state, setState] = useState('idle') // idle | requesting | recording | done | denied | unsupported
  const [levels, setLevels] = useState(() => new Array(28).fill(0.08))
  const [seconds, setSeconds] = useState(0)
  const [blobUrl, setBlobUrl] = useState(null)
  const rec = useRef(null), stream = useRef(null), raf = useRef(null), ctx = useRef(null), chunks = useRef([]), timer = useRef(null)

  const cleanup = useCallback(() => {
    cancelAnimationFrame(raf.current); clearInterval(timer.current)
    if (stream.current) { releaseMic(); stream.current = null }
    ctx.current?.close().catch(() => {}); ctx.current = null
  }, [])

  const start = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { setState('unsupported'); return }
    setState('requesting')
    try {
      const s = await acquireMic()
      stream.current = s
      const ac = new (window.AudioContext || window.webkitAudioContext)()
      ctx.current = ac
      const src = ac.createMediaStreamSource(s)
      const an = ac.createAnalyser(); an.fftSize = 256; src.connect(an)
      const data = new Uint8Array(an.frequencyBinCount)
      const tick = () => {
        an.getByteFrequencyData(data)
        const bars = 28, step = Math.floor(data.length / bars)
        const next = []
        for (let i = 0; i < bars; i++) { let sum = 0; for (let k = 0; k < step; k++) sum += data[i * step + k]; next.push(Math.max(0.08, Math.min(1, (sum / step / 255) * 1.6))) }
        setLevels(next); raf.current = requestAnimationFrame(tick)
      }
      tick()
      chunks.current = []
      const r = new MediaRecorder(s)
      r.ondataavailable = (e) => chunks.current.push(e.data)
      r.onstop = () => { const b = new Blob(chunks.current, { type: r.mimeType }); setBlobUrl(URL.createObjectURL(b)); setState('done'); cleanup() }
      r.start(); rec.current = r
      setSeconds(0); timer.current = setInterval(() => setSeconds((x) => x + 1), 1000)
      setState('recording')
    } catch (e) { setState('denied'); cleanup() }
  }, [cleanup])

  const stop = useCallback(() => { if (rec.current && rec.current.state !== 'inactive') rec.current.stop() }, [])
  const reset = useCallback(() => { if (blobUrl) URL.revokeObjectURL(blobUrl); setBlobUrl(null); setState('idle'); setSeconds(0); setLevels(new Array(28).fill(0.08)) }, [blobUrl])
  useEffect(() => () => cleanup(), [cleanup])
  return { state, levels, seconds, blobUrl, start, stop, reset }
}
