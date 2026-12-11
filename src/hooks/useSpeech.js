import { useCallback, useEffect, useRef, useState } from 'react'
import { useServerSpeech } from './useServerSpeech.js'

const SR = () => window.SpeechRecognition || window.webkitSpeechRecognition
export const speechSupported = () => !!SR()
/** Safari (iOS/macOS) لا يُرسل نتائج موثوقة في الوضع المستمر؛ نستخدم دورات قصيرة تُعاد تلقائياً */
export const isSafariEngine = () => typeof navigator !== 'undefined' && /apple/i.test(navigator.vendor || '') && !/CriOS|FxiOS|EdgiOS/.test(navigator.userAgent)
export const engineName = () => (isSafariEngine() ? 'Safari (Apple)' : /Chrome|CriOS/.test(navigator.userAgent) ? 'Chrome (Google)' : 'المتصفح')

/**
 * التعرّف على الكلام عبر محرك المتصفح (Web Speech API).
 * ملاحظة شفافية: المحرك تابع للمتصفح (Apple في Safari، Google في Chrome) وقد يُرسل الصوت إلى خوادمه.
 * على iOS يتوقف المحرك بعد كل سكتة؛ نعيد تشغيله تلقائياً ما دامت الجلسة نشطة.
 */
/** محرك المتصفح (Web Speech API) — بديل عند تعذّر محرك الخادم */
export function useBrowserSpeech({ lang = 'ar-SA' } = {}) {
  const supported = speechSupported()
  const [state, setState] = useState('idle') // idle | listening | stopped | error
  const [finalText, setFinalText] = useState('')
  const [interim, setInterim] = useState('')
  const [error, setError] = useState(null)
  const [restarts, setRestarts] = useState(0)
  const [events, setEvents] = useState(0)
  const rec = useRef(null), active = useRef(false), prevFinal = useRef(''), sessionFinal = useRef(''), sessionInterim = useRef('')
  const startedAt = useRef(0), restartTimes = useRef([])

  const spawn = useCallback(() => {
    const C = SR(); if (!C) return
    const r = new C()
    r.lang = lang; r.continuous = !isSafariEngine(); r.interimResults = true; r.maxAlternatives = 1
    r.onresult = (e) => {
      setEvents((x) => x + 1)
      let fin = '', inter = ''
      for (let i = 0; i < e.results.length; i++) { const t = e.results[i][0]?.transcript || ''; if (e.results[i].isFinal) fin += ' ' + t; else inter += ' ' + t }
      sessionFinal.current = fin; sessionInterim.current = inter
      setFinalText((prevFinal.current + ' ' + fin).trim()); setInterim(inter.trim())
    }
    r.onerror = (e) => {
      if (['no-speech', 'aborted'].includes(e.error)) return
      setError(e.error); active.current = false; setState('error')
    }
    r.onend = () => {
      prevFinal.current = (prevFinal.current + ' ' + sessionFinal.current + ' ' + sessionInterim.current).trim()
      sessionFinal.current = ''; sessionInterim.current = ''
      setFinalText(prevFinal.current); setInterim('')
      if (!active.current) { setState((s) => (s === 'error' ? s : 'stopped')); return }
      const now = Date.now(); restartTimes.current = restartTimes.current.filter((t) => now - t < 4000).concat(now)
      if (restartTimes.current.length > 8) { setError('restart-loop'); setState('error'); active.current = false; return }
      try { spawn(); setRestarts((x) => x + 1) } catch { setError('restart'); setState('error'); active.current = false }
    }
    rec.current = r
    r.start()
  }, [lang])

  /** يجب استدعاؤه داخل حدث نقر المستخدم (شرط iOS) */
  const start = useCallback(() => {
    if (!supported || active.current) return false
    setError(null); prevFinal.current = ''; sessionFinal.current = ''; sessionInterim.current = ''
    setFinalText(''); setInterim(''); active.current = true; startedAt.current = Date.now(); restartTimes.current = []
    try { spawn(); setState('listening'); return true } catch (e) { setError('start'); setState('error'); active.current = false; return false }
  }, [supported, spawn])

  const stop = useCallback(() => { active.current = false; try { rec.current?.stop() } catch {} }, [])
  const reset = useCallback(() => { stop(); prevFinal.current = ''; setFinalText(''); setInterim(''); setError(null); setState('idle') }, [stop])
  useEffect(() => () => { active.current = false; try { rec.current?.abort() } catch {} }, [])

  const heard = (finalText + ' ' + interim).trim()
  return { supported, state, finalText, interim, heard, error, restarts, events, engine: engineName(), engineId: 'browser', start, stop: () => { stop(); return Promise.resolve() }, reset, elapsed: () => (startedAt.current ? Date.now() - startedAt.current : 0) }
}

/**
 * المحرك الفعلي: محرك ماهر على الخادم (نموذج قرآني) إن كان متاحاً، وإلا محرك المتصفح.
 * الواجهة واحدة: { supported, state, heard, finalText, interim, error, events, engine, start(), stop(): Promise, reset() }
 */
export function useSpeech(opts) {
  const server = useServerSpeech()
  const browser = useBrowserSpeech(opts)
  return server.supported ? server : browser
}

export const SPEECH_ERRORS = {
  'not-allowed': 'لم يُسمح للمتصفح باستخدام التعرّف على الكلام.',
  'service-not-allowed': 'خدمة التعرّف على الكلام غير متاحة في هذا المتصفح.',
  'audio-capture': 'تعذّر التقاط الصوت لمحرك التعرّف.',
  'language-not-supported': 'المتصفح لا يدعم التعرّف على العربية.',
  network: 'محرك التعرّف يحتاج إلى اتصال بالإنترنت.',
  'restart-loop': 'توقف محرك التعرّف مراراً؛ أعد المحاولة.',
}
