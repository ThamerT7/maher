// ضغطة مطوّلة على كلمة أو علامة آية: تفتح التفصيل دون أن تتداخل مع اللمسة القصيرة (إظهار الأدوات) أو السحب (تقليب الصفحة).
const HOLD = 450 // م‌ث
const SLOP = 8 // بكسل: حركة أكبر تلغي الضغطة

let st = { timer: 0, fired: false, x: 0, y: 0 }
const cancel = () => { if (st.timer) clearTimeout(st.timer); st.timer = 0 }
if (typeof window !== 'undefined') window.addEventListener('maher-cancel-press', cancel)
export const cancelPress = () => window.dispatchEvent(new Event('maher-cancel-press'))

/** يعيد معالجات أحداث تُنشر على العنصر. onLong عند اكتمال الضغطة المطوّلة؛ النقرة القصيرة تمرّ كالمعتاد (تصعد للأب). */
export function longPress(onLong) {
  return {
    onPointerDown: (e) => {
      if (e.button != null && e.button !== 0) return
      cancel()
      st = { timer: 0, fired: false, x: e.clientX, y: e.clientY }
      st.timer = setTimeout(() => { st.timer = 0; st.fired = true; try { navigator.vibrate?.(12) } catch {} onLong(e) }, HOLD)
    },
    onPointerMove: (e) => { if (st.timer && (Math.abs(e.clientX - st.x) > SLOP || Math.abs(e.clientY - st.y) > SLOP)) cancel() },
    onPointerUp: cancel,
    onPointerCancel: cancel,
    onPointerLeave: cancel,
    onClick: (e) => { if (st.fired) { st.fired = false; e.preventDefault(); e.stopPropagation() } },
    onContextMenu: (e) => e.preventDefault(),
  }
}
