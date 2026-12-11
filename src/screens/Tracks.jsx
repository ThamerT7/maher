import React from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, Lock } from 'lucide-react'
import { Page } from '../components/Shell.jsx'
import { TopBar, Chip, StateChip } from '../components/ui.jsx'
import { TRACKS, SKILLS } from '../data/skills.js'
import { lessonForSkill } from '../data/lessons.js'
import { useStore } from '../store/useStore.js'
import { ar, cx } from '../lib/format.js'

export default function Tracks() {
  const nav = useNavigate()
  const skills = useStore((s) => s.skills)
  const unlocked = (s) => s.req.every((r) => ['aiMastery', 'humanMastery', 'reinforcing'].includes(skills[r]?.state))
  return (
    <Page>
      <TopBar title="مسارات التعلم المنهجي" sub="من تأسيس القراءة إلى الإتقان" />
      <div className="px-5 flex flex-col gap-6 mt-2">
        {TRACKS.map((t, ti) => (
          <section key={t.id}>
            <button onClick={() => nav(t.route)} className="w-full flex items-center gap-3 text-right mb-3">
              <span className="w-11 h-11 rounded-2xl grid place-items-center quran text-xl text-white shrink-0" style={{ background: t.color }}>{t.icon}</span>
              <span className="flex-1"><span className="block font-semibold">المسار {ar(ti + 1)} — {t.name}</span><span className="block text-[11px] text-[var(--color-ink-3)]">{t.desc}</span></span>
              <ChevronLeft size={18} className="text-[var(--color-ink-3)]" />
            </button>
            <ol className="card divide-y divide-[var(--color-line)]">
              {SKILLS.filter((s) => s.track === t.id).map((s) => { const st = skills[s.id]?.state || 'unassessed'; const open = unlocked(s) || st !== 'unassessed'; const l = lessonForSkill(s.id); return (
                <li key={s.id}>
                  <button onClick={() => nav(l ? `/lesson/${l.id}` : `/mastery/skill/${s.id}`)} className={cx('w-full px-4 py-3 flex items-center gap-3 text-right', !open && 'opacity-55')}>
                    <span className={cx('w-2 h-2 rounded-full shrink-0', ['aiMastery', 'humanMastery'].includes(st) ? 'bg-[var(--color-brand)]' : st === 'reinforcing' ? 'bg-[var(--color-gold)]' : ['needsPractice', 'review'].includes(st) ? 'bg-[var(--color-rose)]' : st === 'learning' ? 'bg-[var(--color-sage)]' : 'bg-[var(--color-line)]')} />
                    <span className="flex-1 text-sm">{s.name}</span>
                    {!open ? <Chip><Lock size={11} /> يتطلب ما قبله</Chip> : <StateChip state={st} />}
                  </button>
                </li>
              ) })}
            </ol>
          </section>
        ))}
        <p className="text-[11px] text-[var(--color-ink-3)] leading-relaxed">القفل إرشادي فقط: يمكنك فتح أي درس مباشرة من البحث أو من الخريطة، ولا نُجبرك على تكرار مهارة أثبتَّها.</p>
      </div>
    </Page>
  )
}
