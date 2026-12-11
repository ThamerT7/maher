import { useEffect, useState } from 'react'
export function useTheme() {
  const [theme, setTheme] = useState(() => (document.documentElement.classList.contains('dark') ? 'dark' : 'light'))
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    try { localStorage.setItem('maher-theme', theme) } catch {}
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = theme === 'dark' ? '#141816' : '#F8F6EF'
  }, [theme])
  return [theme, setTheme]
}
