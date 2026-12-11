import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { Page } from '../components/Shell.jsx'
import { TopBar, Card, Chip } from '../components/ui.jsx'
import { LETTERS, SIFAT_GROUPS, SIFAT_NAMES } from '../data/letters.js'
import { Example } from './LetterLesson.jsx'
import { ar, cx } from '../lib/format.js'

export default function Sifat() {
  const nav = useNavigate()
  const [sel, setSel] = useState('ض')
  const [sifa, setSifa] = useState(null)
  const l = LETTERS.find((x) => x.ch === sel)
  const lettersWith = sifa ? LETTERS.filter((x) => x.sifat.includes(sifa)) : []
  return (
    <Page>
      <TopBar title="مستكشف الصفات" sub="ما يميّز الحرف عن أخيه في المخرج نفسه" />
      <div className="px-5">
        <div className="card p-3">
          <div className="grid grid-cols-10 gap-1">
            {LETTERS.map((x) => <button key={x.ch} onClick={() => { setSel(x.ch); setSifa(null) }} className={cx('aspect-square rounded-lg quran text-xl grid place-items-center transition', sel === x.ch ? 'bg-[var(--color-brand)] text-white' : sifa && x.sifat.includes(sifa) ? 'bg-[color-mix(in_oklab,var(--color-gold)_30%,transparent)]' : 'hover:bg-[var(--color-surface-2)]')}>{x.ch}</button>)}
          </div>
        </div>
        <Card className="mt-3">
          <div className="flex items-center gap-4">
            <span className="quran text-6xl text-[var(--color-brand)] dark:text-[#9CCDB9] leading-none">{l.ch}</span>
            <div className="flex-1"><p className="font-semibold">{l.name}</p><p className="text-xs text-[var(--color-ink-3)]">{ar(l.sifat.length)} صفات</p><button onClick={() => nav(`/academy/makharij/${l.ch}`)} className="text-xs text-[var(--color-brand)] mt-1 flex items-center">درس الحرف <ChevronLeft size={13} /></button></div>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">{l.sifat.map((s) => <Chip key={s} onClick={() => setSifa(sifa === s ? null : s)} tone={sifa === s ? 'brand' : ''}>{SIFAT_NAMES[s]}</Chip>)}</div>
        </Card>
        {sifa && <Card className="mt-3 rise"><p className="text-xs font-semibold text-[var(--color-ink-3)]">{SIFAT_NAMES[sifa]}</p><p className="text-sm mt-1 leading-relaxed">{SIFAT_GROUPS.flatMap((g) => g.items).find((i) => i[0] === sifa)?.[1]}</p><p className="text-xs text-[var(--color-ink-3)] mt-2">الحروف: <span className="quran text-base">{lettersWith.map((x) => x.ch).join(' ')}</span></p></Card>}
        <div className="mt-6 flex flex-col gap-4">
          {SIFAT_GROUPS.map((g) => (
            <section key={g.id}>
              <p className="text-sm font-semibold mb-2">{g.title}</p>
              <div className="card divide-y divide-[var(--color-line)]">
                {g.items.map(([id, desc, letters]) => (
                  <button key={id} onClick={() => setSifa(id)} className={cx('w-full px-4 py-3 text-right flex items-start gap-3', sifa === id && 'bg-[var(--color-surface-2)]')}>
                    <span className="flex-1"><span className="block text-sm font-medium">{SIFAT_NAMES[id]}</span><span className="block text-[11px] text-[var(--color-ink-2)] mt-0.5 leading-relaxed">{desc}</span></span>
                    <span className="quran text-base text-[var(--color-brand)] dark:text-[#9CCDB9] shrink-0 max-w-[40%] text-left">{letters}</span>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
        <Card className="mt-5"><p className="text-sm font-semibold">تطبيق قرآني: الاستطالة والإطباق في الضاد</p><div className="mt-2 grid grid-cols-2 gap-2"><Example w="ٱلْمَغْضُوبِ" /><Example w="ٱلضَّآلِّينَ" /></div><p className="text-[11px] text-[var(--color-ink-3)] mt-2">تمارين التمييز السمعي والتقييم العملي لكل صفة تُقدَّم داخل درس الحرف.</p></Card>
      </div>
    </Page>
  )
}
