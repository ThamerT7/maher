import { useEffect, useState } from 'react'
import { loadSurah, loadSurahList } from '../lib/quran.js'
export function useSurah(n) {
  const [data, setData] = useState(null)
  useEffect(() => { let ok = true; setData(null); loadSurah(n).then((d) => ok && setData(d)); return () => { ok = false } }, [n])
  return data
}
export function useSurahList() {
  const [list, setList] = useState([])
  useEffect(() => { loadSurahList().then(setList) }, [])
  return list
}
