import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Bookmark, History, Settings2 } from 'lucide-react'
import { Page } from '../components/Shell.jsx'
import { Chip } from '../components/ui.jsx'
import { useSurahList } from '../hooks/useSurah.js'
import { useStore } from '../store/useStore.js'
import { ar, cx } from '../lib/format.js'

const TABS = ['السور', 'الأجزاء', 'الصفحات', 'المحفوظات']

export default function QuranIndex() {
  const nav = useNavigate()
  const list = useSurahList()
  const { bookmarks, history } = useStore()
  const [tab, setTab] = useState(0)
  const [q, setQ] = useState('')
  const filtered = useMemo(() => list.filter((s) => !q || s.name.includes(q) || s.en.toLowerCase().includes(q.toLowerCase()) || String(s.n) === q), [list, q])
  const juz = useMemo(() => { const m = {}; for (const s of list) (m[s.juz] ||= []).push(s); return m }, [list])

  return (
    <Page>
      <header className="px-5 pt-5">
        <div className="flex items-center justify-between">
          <div><p className="eyebrow">رواية حفص عن عاصم · المصحف العثماني</p><h1 className="text-2xl font-semibold mt-1">المصحف</h1></div>
          <button onClick={() => nav('/settings')} className="w-10 h-10 rounded-full card grid place-items-center" aria-label="إعدادات القراءة"><Settings2 size={18} /></button>
        </div>
        <label className="mt-4 card flex items-center gap-2 px-4 py-3">
          <Search size={18} className="text-[var(--color-ink-3)]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن سورة أو رقم" className="flex-1 bg-transparent outline-none text-sm" />
        </label>
        {history[0] && (
          <button onClick={() => nav(`/quran/${history[0].surah}?ayah=${history[0].ayah}`)} className="mt-3 w-full card-brand !rounded-2xl p-3.5 flex items-center gap-3 text-right">
            <History size={18} className="opacity-80" />
            <span className="flex-1"><span className="block text-[11px] opacity-75">تابع القراءة</span><span className="block text-sm font-medium">{list.find((s) => s.n === history[0].surah)?.name} · آية {ar(history[0].ayah)}</span></span>
          </button>
        )}
        <div className="mt-4 flex gap-1 bg-[var(--color-surface-2)] p-1 rounded-full">
          {TABS.map((t, i) => <button key={t} onClick={() => setTab(i)} className={cx('flex-1 py-1.5 rounded-full text-xs font-medium transition', tab === i ? 'bg-[var(--color-surface)] shadow-sm' : 'text-[var(--color-ink-3)]')}>{t}</button>)}
        </div>
      </header>

      <div className="px-5 mt-4">
        {tab === 0 && (
          <ul className="card divide-y divide-[var(--color-line)] overflow-hidden">
            {filtered.map((s) => (
              <li key={s.n}><button onClick={() => nav(`/quran/${s.n}`)} className="w-full flex items-center gap-3 px-4 py-3 text-right hover:bg-[var(--color-surface-2)] transition">
                <span className="w-9 h-9 rounded-xl bg-[var(--color-surface-2)] grid place-items-center text-xs tabular font-semibold text-[var(--color-ink-2)]">{ar(s.n)}</span>
                <span className="flex-1"><span className="quran text-[1.15rem] leading-none">{s.name}</span><span className="block text-[11px] text-[var(--color-ink-3)] mt-1">{s.type} · {ar(s.count)} آيات · صفحة {ar(s.page)}</span></span>
                {bookmarks.some((b) => b.surah === s.n) && <Bookmark size={14} className="text-[var(--color-gold-600)]" fill="currentColor" />}
              </button></li>
            ))}
          </ul>
        )}
        {tab === 1 && (
          <div className="flex flex-col gap-3">
            {Object.entries(juz).map(([j, ss]) => (
              <div key={j} className="card p-4">
                <div className="flex items-center justify-between"><p className="font-semibold text-sm">الجزء {ar(j)}</p><button onClick={() => nav(`/quran/${ss[0].n}`)} className="text-xs text-[var(--color-brand)]">افتح</button></div>
                <div className="flex flex-wrap gap-1.5 mt-2">{ss.map((s) => <Chip key={s.n} onClick={() => nav(`/quran/${s.n}`)} className="quran !text-sm">{s.name}</Chip>)}</div>
              </div>
            ))}
          </div>
        )}
        {tab === 2 && (
          <div className="grid grid-cols-5 gap-2">
            {Array.from({ length: 60 }, (_, i) => i * 10 + 1).map((p) => { const s = [...list].reverse().find((x) => x.page <= p); return <button key={p} onClick={() => s && nav(`/quran/${s.n}`)} className="card py-3 text-sm tabular font-medium">{ar(p)}</button> })}
          </div>
        )}
        {tab === 3 && (
          <div className="flex flex-col gap-4">
            <div><p className="text-xs font-semibold text-[var(--color-ink-3)] mb-2">العلامات المرجعية</p>
              <ul className="card divide-y divide-[var(--color-line)]">{bookmarks.map((b) => <li key={`${b.surah}-${b.ayah}`}><button onClick={() => nav(`/quran/${b.surah}?ayah=${b.ayah}`)} className="w-full flex items-center gap-3 px-4 py-3 text-right"><Bookmark size={16} className="text-[var(--color-gold-600)]" /><span className="quran">{list.find((s) => s.n === b.surah)?.name}</span><span className="text-xs text-[var(--color-ink-3)] ms-auto">آية {ar(b.ayah)}</span></button></li>)}</ul></div>
            <div><p className="text-xs font-semibold text-[var(--color-ink-3)] mb-2">سجل القراءة</p>
              <ul className="card divide-y divide-[var(--color-line)]">{history.map((h) => <li key={h.surah}><button onClick={() => nav(`/quran/${h.surah}?ayah=${h.ayah}`)} className="w-full flex items-center gap-3 px-4 py-3 text-right"><History size={16} className="text-[var(--color-ink-3)]" /><span className="quran">{list.find((s) => s.n === h.surah)?.name}</span><span className="text-xs text-[var(--color-ink-3)] ms-auto">{h.at}</span></button></li>)}</ul></div>
          </div>
        )}
      </div>
    </Page>
  )
}
