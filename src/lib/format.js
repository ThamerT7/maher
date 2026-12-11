export const ar = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d])
export const pct = (n) => `${ar(Math.round(n))}٪`
export const todayKey = () => new Date().toISOString().slice(0, 10)
export const daysFrom = (d) => { const x = new Date(); x.setDate(x.getDate() + d); return x.toISOString().slice(0, 10) }
export const relDay = (iso) => {
  const diff = Math.round((new Date(iso) - new Date(todayKey())) / 86400000)
  if (diff <= 0) return 'اليوم'
  if (diff === 1) return 'غداً'
  if (diff === 2) return 'بعد يومين'
  if (diff <= 10) return `بعد ${ar(diff)} أيام`
  return `بعد ${ar(diff)} يوماً`
}
export const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'صباح النور' : h < 17 ? 'طاب يومك' : 'مساء النور' }
export const cx = (...a) => a.filter(Boolean).join(' ')
