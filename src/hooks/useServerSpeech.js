import { useCallback, useEffect, useRef, useState } from 'react'
import { acquireMic, releaseMic, micSupported } from '../lib/mic.js'
import { useAsrStatus } from '../lib/asrStatus.js'

/**
 * التعرّف على الكلام عبر محرك ماهر على الخادم (نموذج مخصّص لتلاوة القرآن).
 * يلتقط الصوت من الميكروفون، يحوّله إلى PCM 16 kHz داخل AudioWorklet، ويبثّه عبر WebSocket؛ الخادم يعيد النص فقط.
 * واجهة الاستخدام مطابقة لـ useSpeech (محرك المتصفح) حتى تعمل كل الشاشات بلا تغيير.
 */
const WORKLET_SRC = `
class MaherPcm extends AudioWorkletProcessor {
  constructor() { super(); this.ratio = sampleRate / 16000; this.carry = new Float32Array(0); this.out = new Int16Array(1600); this.o = 0 }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0]; if (!ch) return true
    const inp = new Float32Array(this.carry.length + ch.length); inp.set(this.carry); inp.set(ch, this.carry.length)
    const n = Math.floor(inp.length / this.ratio)
    for (let i = 0; i < n; i++) {
      const s = Math.floor(i * this.ratio), e = Math.max(s + 1, Math.floor((i + 1) * this.ratio))
      let acc = 0; for (let k = s; k < e; k++) acc += inp[k]
      const v = Math.max(-1, Math.min(1, acc / (e - s)))
      this.out[this.o++] = v < 0 ? v * 32768 : v * 32767
      if (this.o === this.out.length) { this.port.postMessage(this.out.buffer, [this.out.buffer]); this.out = new Int16Array(1600); this.o = 0 }
    }
    this.carry = inp.slice(Math.floor(n * this.ratio))
    return true
  }
}
registerProcessor('maher-pcm', MaherPcm)`
let workletUrl = null
const wsUrl = () => `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/asr`
const isApple = () => /apple/i.test(navigator.vendor || '') || /iPhone|iPad|iPod/.test(navigator.userAgent)
/** نوع الحاوية المتاح لمسجّل المتصفح (Safari: mp4/AAC، غيره: webm/opus) */
const recorderMime = () => { if (!window.MediaRecorder) return null; for (const m of ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/ogg;codecs=opus']) if (MediaRecorder.isTypeSupported(m)) return m; return '' }
/** مسار الالتقاط: على أجهزة Apple نعتمد مسجّل المتصفح (أثبت من AudioWorklet على iOS)، وإلا PCM عبر AudioWorklet */
export const capturePath = () => { const forced = (() => { try { return localStorage.getItem('maher-capture') } catch { return null } })(); if (forced === 'pcm' || forced === 'rec') return forced; return isApple() && recorderMime() != null ? 'rec' : 'pcm' }

export function useServerSpeech() {
  const status = useAsrStatus()
  const supported = status.ok && micSupported() && !!window.WebSocket && !!(window.AudioContext || window.webkitAudioContext)
  const [state, setState] = useState('idle') // idle | listening | stopped | error
  const [finalText, setFinalText] = useState('')
  const [interim, setInterim] = useState('')
  const [error, setError] = useState(null)
  const [events, setEvents] = useState(0)
  const [stats, setStats] = useState({ calls: 0, ms: 0, audio: 0, peak: 0, sec: 0, fmt: '', path: '' })
  const active = useRef(false), ws = useRef(null), ctx = useRef(null), node = useRef(null), src = useRef(null), mic = useRef(false), rec = useRef(null), recTimer = useRef(null)
  const finals = useRef([]), queue = useRef([]), startedAt = useRef(0), doneResolve = useRef(null)
  const wordsRef = useRef([]) // كل كلمة نهائية مع زمنها المطلق منذ بداية الجلسة (لفحص الحركات)
  const pendingChecks = useRef(0)
  const [checks, setChecks] = useState(() => new Map()) // رقم الآية العالمي → نتيجة فحص الحركات

  const teardown = useCallback(() => {
    clearInterval(recTimer.current); recTimer.current = null
    try { if (rec.current && rec.current.state !== 'inactive') rec.current.stop() } catch {}
    try { rec.current?.stream?.getTracks().forEach((t) => t.stop()) } catch {}
    rec.current = null
    try { node.current?.port?.postMessage?.('stop') } catch {}
    try { node.current?.disconnect() } catch {}
    try { src.current?.disconnect() } catch {}
    node.current = null; src.current = null
    const c = ctx.current; ctx.current = null
    if (c) c.close().catch(() => {})
    if (mic.current) { releaseMic(); mic.current = false }
  }, [])

  const fail = useCallback((code) => { setError(code); setState('error'); active.current = false; teardown(); try { ws.current?.close() } catch {} ; doneResolve.current?.(); doneResolve.current = null }, [teardown])

  const sendPcm = (buf) => { const w = ws.current; if (w && w.readyState === 1) w.send(buf); else if (w && w.readyState === 0) queue.current.push(buf) }

  const openSocket = useCallback(() => {
    const w = new WebSocket(wsUrl())
    w.binaryType = 'arraybuffer'
    w.onopen = () => { w.send(JSON.stringify({ type: 'start', format: capturePath() === 'rec' ? (recorderMime() || 'container') : 'pcm16' })); queue.current.forEach((b) => w.send(b)); queue.current = [] }
    w.onmessage = (e) => {
      let d; try { d = JSON.parse(e.data) } catch { return }
      if (d.type === 'partial') { setEvents((x) => x + 1); setInterim(d.text || ''); setStats((s) => ({ ...s, calls: s.calls + 1, ms: d.ms })) }
      else if (d.type === 'final') { setEvents((x) => x + 1); if (d.text) { finals.current = finals.current.concat(d.text); const t0 = Number(d.t0) || 0; wordsRef.current = wordsRef.current.concat((d.words || []).map((w) => ({ w: w.w, s: t0 + (w.s || 0), e: t0 + (w.e || 0) }))) } setFinalText(finals.current.join(' ')); setInterim(''); setStats((s) => ({ ...s, calls: s.calls + 1, ms: d.ms, audio: s.audio + (d.audio || 0) })) }
      else if (d.type === 'done') { setInterim(''); setState((s) => (s === 'error' ? s : 'stopped')); doneResolve.current?.(); doneResolve.current = null; try { w.close() } catch {} }
      else if (d.type === 'level') { setStats((s) => ({ ...s, peak: d.peak, sec: d.sec, fmt: d.fmt })) }
      else if (d.type === 'check') { pendingChecks.current = Math.max(0, pendingChecks.current - 1); setChecks((m) => { const n = new Map(m); n.set(d.g, { notes: d.notes || [], checked: d.checked || 0, error: d.error || null, ms: d.ms }); return n }) }
      else if (d.type === 'error') { fail('engine') }
      else if (d.type === 'ready' && d.error) { fail('engine') }
    }
    w.onerror = () => { if (active.current) fail('network') }
    w.onclose = () => { if (active.current) fail('network') }
    ws.current = w
  }, [fail])

  /** مسار مسجّل المتصفح: MediaRecorder بقطع قصيرة تُبثّ كما هي والخادم يفكّها */
  const attachRecorder = useCallback(async () => {
    const stream = await acquireMic(); mic.current = true
    if (!active.current) return
    const mime = recorderMime()
    const own = new MediaStream(stream.getAudioTracks().map((t) => t.clone()))
    const r = mime ? new MediaRecorder(own, { mimeType: mime, audioBitsPerSecond: 64000 }) : new MediaRecorder(own)
    r.ondataavailable = (e) => { if (e.data && e.data.size) e.data.arrayBuffer().then((buf) => sendPcm(buf)) }
    r.onerror = () => fail('audio-capture')
    r.start(400)
    rec.current = r
    recTimer.current = setInterval(() => { try { if (r.state === 'recording') r.requestData() } catch {} }, 500)
  }, [fail])

  const attachCapture = useCallback(async () => {
    const ac = ctx.current
    try {
      if (!workletUrl) workletUrl = URL.createObjectURL(new Blob([WORKLET_SRC], { type: 'text/javascript' }))
      await ac.audioWorklet.addModule(workletUrl)
    } catch { workletUrl = null }
    const stream = await acquireMic(); mic.current = true
    if (!active.current) return
    const s = ac.createMediaStreamSource(stream); src.current = s
    const sink = ac.createGain(); sink.gain.value = 0; sink.connect(ac.destination)
    if (ac.audioWorklet && workletUrl) {
      const n = new AudioWorkletNode(ac, 'maher-pcm', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1 })
      n.port.onmessage = (e) => sendPcm(e.data)
      s.connect(n); n.connect(sink); node.current = n
    } else { // بديل للمتصفحات القديمة
      const ratio = ac.sampleRate / 16000
      const n = ac.createScriptProcessor(4096, 1, 1)
      let carry = new Float32Array(0)
      n.onaudioprocess = (ev) => {
        const ch = ev.inputBuffer.getChannelData(0)
        const inp = new Float32Array(carry.length + ch.length); inp.set(carry); inp.set(ch, carry.length)
        const cnt = Math.floor(inp.length / ratio), out = new Int16Array(cnt)
        for (let i = 0; i < cnt; i++) { const a = Math.floor(i * ratio), b = Math.max(a + 1, Math.floor((i + 1) * ratio)); let acc = 0; for (let k = a; k < b; k++) acc += inp[k]; const v = Math.max(-1, Math.min(1, acc / (b - a))); out[i] = v < 0 ? v * 32768 : v * 32767 }
        carry = inp.slice(Math.floor(cnt * ratio)); sendPcm(out.buffer)
      }
      s.connect(n); n.connect(sink); node.current = n
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {})
  }, [])

  /** يجب استدعاؤه داخل حدث نقر المستخدم (شرط iOS لإنشاء AudioContext) */
  const start = useCallback(() => {
    if (!supported || active.current) return false
    setError(null); finals.current = []; queue.current = []; wordsRef.current = []; pendingChecks.current = 0; setChecks(new Map()); setFinalText(''); setInterim(''); setEvents(0); setStats({ calls: 0, ms: 0, audio: 0 })
    active.current = true; startedAt.current = Date.now(); setState('listening')
    try {
      const path = capturePath()
      setStats((s) => ({ ...s, path }))
      openSocket()
      const onErr = (e) => fail(e?.name === 'NotAllowedError' || e?.name === 'SecurityError' ? 'not-allowed' : 'audio-capture')
      if (path === 'rec') { attachRecorder().catch(onErr); return true }
      const AC = window.AudioContext || window.webkitAudioContext
      ctx.current = new AC({ latencyHint: 'interactive' })
      if (ctx.current.state === 'suspended') ctx.current.resume().catch(() => {})
      attachCapture().catch(onErr)
      return true
    } catch (e) { fail('start'); return false }
  }, [supported, openSocket, attachCapture, attachRecorder, fail])

  /** يوقف الالتقاط ويعيد وعداً يكتمل عند وصول آخر نص من الخادم */
  const stop = useCallback(() => {
    if (!active.current) return Promise.resolve()
    active.current = false
    teardown()
    const w = ws.current
    return new Promise((resolve) => {
      doneResolve.current = resolve
      const t = setTimeout(() => { if (doneResolve.current === resolve) { doneResolve.current = null; setState((s) => (s === 'error' ? s : 'stopped')); try { w?.close() } catch {}; resolve() } }, pendingChecks.current > 0 ? 20000 : 6000)
      const done = () => { clearTimeout(t); resolve() }
      doneResolve.current = done
      if (w && w.readyState === 1) w.send(JSON.stringify({ type: 'stop' }))
      else if (w && w.readyState === 0) w.addEventListener('open', () => w.send(JSON.stringify({ type: 'stop' })), { once: true })
      else { clearTimeout(t); doneResolve.current = null; setState((s) => (s === 'error' ? s : 'stopped')); resolve() }
    })
  }, [teardown])

  const reset = useCallback(() => { stop(); finals.current = []; setFinalText(''); setInterim(''); setError(null); setState('idle') }, [stop])
  useEffect(() => () => { active.current = false; teardown(); try { ws.current?.close() } catch {} }, [teardown])

  /** يطلب فحص حركات آية سُمعت بين t0 و t1 (ثوانٍ منذ بداية الجلسة)؛ النتيجة تصل في checks */
  const check = useCallback((g, t0, t1) => { const w = ws.current; if (!w || w.readyState !== 1) return false; w.send(JSON.stringify({ type: 'check', g, t0: Math.round(t0 * 100) / 100, t1: Math.round(t1 * 100) / 100 })); pendingChecks.current++; return true }, [])
  const tashkeel = !!status.tashkeel?.available
  const heard = (finalText + ' ' + interim).trim()
  return { supported, state, finalText, interim, heard, error, restarts: 0, events, stats, engine: status.engine?.name || 'ماهر', engineId: 'server', start, stop, reset, check, checks, tashkeel, words: () => wordsRef.current, elapsed: () => (startedAt.current ? Date.now() - startedAt.current : 0) }
}
