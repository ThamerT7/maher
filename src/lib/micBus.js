// ناقل بسيط لزر الميكروفون المركزي: الشاشة الحالية تسجّل ما يفعله الزر (بدء/إنهاء التلاوة) وحالته.
import { useSyncExternalStore, useEffect } from 'react'

let state = { handler: null, status: 'idle', label: 'صحّح تلاوتك' }
const subs = new Set()
const emit = () => subs.forEach((f) => f())
export const micBus = {
  get: () => state,
  set: (patch) => { state = { ...state, ...patch }; emit() },
  clear: () => { state = { handler: null, status: 'idle', label: 'صحّح تلاوتك' }; emit() },
  subscribe: (f) => { subs.add(f); return () => subs.delete(f) },
}
export const useMicBus = () => useSyncExternalStore(micBus.subscribe, micBus.get, micBus.get)

/** تسجّل الشاشة معالجاً للزر المركزي طوال عمرها؛ يُستدعى داخل حدث النقر مباشرة (شرط iOS لبدء التعرّف) */
export function useMicAction(handler, status, label) {
  useEffect(() => { micBus.set({ handler, status, label }) }, [handler, status, label])
  useEffect(() => () => micBus.clear(), [])
}
