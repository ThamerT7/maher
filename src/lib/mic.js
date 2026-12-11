// تيار ميكروفون مشترك: iOS لا يحب طلبين متزامنين لـ getUserMedia، فنعيد التيار نفسه لكل من المسجّل ومحرك التعرّف.
let stream = null, pending = null, users = 0

export async function acquireMic() {
  users++
  if (stream && stream.active) return stream
  if (!pending) {
    pending = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } })
      .then((s) => { stream = s; return s })
      .finally(() => { pending = null })
  }
  try { return await pending } catch (e) { users = Math.max(0, users - 1); throw e }
}

export function releaseMic() {
  users = Math.max(0, users - 1)
  if (users === 0 && stream) { stream.getTracks().forEach((t) => t.stop()); stream = null }
}

export const micSupported = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)
