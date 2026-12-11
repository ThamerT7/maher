import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, Lock } from 'lucide-react'
import { Page } from '../components/Shell.jsx'
import { TopBar, Card, Chip, StateChip } from '../components/ui.jsx'
import { LETTERS } from '../data/letters.js'
import { SKILLS } from '../data/skills.js'
import { Example } from './LetterLesson.jsx'
import { useStore } from '../store/useStore.js'
import { ar, cx } from '../lib/format.js'

const UNITS = [
  { skill: 'letters', title: 'الحروف الهجائية', desc: 'معرفة الحروف بأشكالها المفردة والمتصلة', demo: 'letters' },
  { skill: 'harakat', title: 'الحركات القصيرة', desc: 'فتحة، كسرة، ضمة — دون إشباع', demo: 'harakat', lesson: 'foundations-harakat' },
  { skill: 'tanween-sukoon', title: 'التنوين والسكون', desc: 'النون الزائدة لفظاً، والحرف بلا حركة', demo: 'tanween' },
  { skill: 'shaddah', title: 'الشدة', desc: 'حرفان في حرف: ساكن فمتحرك', demo: 'shaddah' },
  { skill: 'long-vowels', title: 'حروف المد', desc: 'الألف والواو والياء الساكنة', demo: 'madd' },
  { skill: 'words', title: 'قراءة الكلمات', desc: 'تركيب الحروف في كلمات قرآنية', demo: 'words' },
  { skill: 'phrases', title: 'الجمل القرآنية', desc: 'قراءة متصلة بطلاقة أولية', demo: 'phrases' },
]
const DEMOS = {
  letters: <div className="grid grid-cols-7 gap-1.5">{LETTERS.map((l) => <span key={l.ch} className="card !rounded-lg aspect-square grid place-items-center quran text-xl">{l.ch}</span>)}</div>,
  harakat: <div className="grid grid-cols-3 gap-2 text-center">{[['بَ', 'فتحة'], ['بِ', 'كسرة'], ['بُ', 'ضمة']].map(([t, n]) => <div key={n} className="card py-3"><span className="quran text-4xl block">{t}</span><span className="text-[11px] text-[var(--color-ink-3)]">{n}</span></div>)}</div>,
  tanween: <div className="grid grid-cols-4 gap-2 text-center">{[['بً', 'تنوين فتح'], ['بٍ', 'تنوين كسر'], ['بٌ', 'تنوين ضم'], ['بْ', 'سكون']].map(([t, n]) => <div key={n} className="card py-3"><span className="quran text-4xl block">{t}</span><span className="text-[10px] text-[var(--color-ink-3)]">{n}</span></div>)}</div>,
  shaddah: <div className="grid grid-cols-2 gap-2"><Example w="رَبِّ" big /><Example w="إِنَّ" big /></div>,
  madd: <div className="grid grid-cols-3 gap-2 text-center">{[['بَا', 'ألف'], ['بُو', 'واو'], ['بِي', 'ياء']].map(([t, n]) => <div key={n} className="card py-3"><span className="quran text-4xl block">{t}</span><span className="text-[11px] text-[var(--color-ink-3)]">مد بال{n}</span></div>)}</div>,
  words: <div className="grid grid-cols-2 gap-2"><Example w="بِسْمِ" big /><Example w="نَعْبُدُ" big /><Example w="ٱلْحَمْدُ" big /><Example w="ٱلنَّاسِ" big /></div>,
  phrases: <p className="quran text-2xl text-center leading-[2]">إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ</p>,
}

export default function Foundations() {
  const nav = useNavigate()
  const skills = useStore((s) => s.skills)
  const [open, setOpen] = useState('harakat')
  return (
    <Page>
      <TopBar title="تأسيس القراءة" sub="من الحرف إلى الجملة القرآنية" />
      <div className="px-5">
        <Card className="!bg-[var(--color-sage-100)] dark:!bg-[rgba(120,153,135,.15)] !border-transparent"><p className="text-sm leading-relaxed">مستوحى من منهج القاعدة النورانية، بأمثلة قرآنية حقيقية وتدرّج في الصعوبة. كل وحدة تنتهي بقراءة عملية مسجّلة، لا باختبار نظري.</p></Card>
        <div className="mt-4 flex flex-col gap-2">
          {UNITS.map((u, i) => { const st = skills[u.skill]?.state || 'unassessed'; const isOpen = open === u.skill; const locked = i > 0 && !['aiMastery', 'humanMastery', 'reinforcing'].includes(skills[UNITS[i - 1].skill]?.state) && st === 'unassessed'; return (
            <div key={u.skill} className={cx('card overflow-hidden', locked && 'opacity-60')}>
              <button onClick={() => setOpen(isOpen ? null : u.skill)} className="w-full p-4 flex items-center gap-3 text-right">
                <span className="w-9 h-9 rounded-xl bg-[var(--color-surface-2)] grid place-items-center text-xs font-semibold tabular">{ar(i + 1)}</span>
                <span className="flex-1"><span className="block text-sm font-medium">{u.title}</span><span className="block text-[11px] text-[var(--color-ink-3)]">{u.desc}</span></span>
                {locked ? <Chip><Lock size={11} /></Chip> : <StateChip state={st} />}
              </button>
              {isOpen && <div className="px-4 pb-4 rise">{DEMOS[u.demo]}<div className="mt-3 flex gap-2">{u.lesson ? <button onClick={() => nav(`/lesson/${u.lesson}`)} className="btn btn-primary !py-2 text-xs flex-1">الدرس التفاعلي</button> : <button onClick={() => nav('/coach?surah=1&ayah=1')} className="btn btn-primary !py-2 text-xs flex-1">تدرّب بالتسجيل</button>}<button onClick={() => nav(`/mastery/skill/${u.skill}`)} className="btn btn-ghost !py-2 text-xs">سجل المهارة <ChevronLeft size={13} /></button></div></div>}
            </div>
          ) })}
        </div>
        <p className="text-[11px] text-[var(--color-ink-3)] mt-4 mb-4">القفل إرشادي: المتعلم الذي أثبت مهارة لا يُطالب بإعادتها.</p>
      </div>
    </Page>
  )
}
