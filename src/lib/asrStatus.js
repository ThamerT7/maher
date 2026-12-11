import { useSyncExternalStore } from 'react'
// حالة محرك التعرّف على الخادم: نسأل مرة عند التحميل (ونعيد السؤال وهو يسخّن)
let status = { checked: false, ok: false, loading: false, engine: null, error: null }
const subs = new Set()
const emit = () => subs.forEach((f) => f())
export const asrStatus = { get: () => status, subscribe: (f) => { subs.add(f); return () => subs.delete(f) } }
export const useAsrStatus = () => useSyncExternalStore(asrStatus.subscribe, asrStatus.get, asrStatus.get)

let tries = 0
export async function checkAsr() {
  try {
    const r = await fetch('/api/asr/health', { cache: 'no-store' })
    if (!r.ok) throw new Error(String(r.status))
    const d = await r.json()
    status = { checked: true, ok: !!d.ok, loading: !!d.loading, engine: d.engine || null, error: d.error || null }
  } catch (e) {
    status = { checked: true, ok: false, loading: false, engine: null, error: 'unreachable' }
  }
  emit()
  if (status.loading && tries++ < 40) setTimeout(checkAsr, 3000)
  return status
}
if (typeof window !== 'undefined') checkAsr()
