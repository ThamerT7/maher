import React from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, Timer } from 'lucide-react'
import { Page } from '../components/Shell.jsx'
import { TopBar, Card, Chip } from '../components/ui.jsx'
import { TAJWEED_GROUPS } from '../data/tajweed.js'
import { useStore } from '../store/useStore.js'
import { ar } from '../lib/format.js'

const ruleSkill = { idhhar: 'tj-nun', 'idgham-ghunna': 'tj-nun', 'idgham-no-ghunna': 'tj-nun', iqlab: 'tj-nun', ikhfa: 'tj-nun', 'ikhfa-shafawi': 'tj-mim', 'idgham-shafawi': 'tj-mim', 'idhhar-shafawi': 'tj-mim', 'madd-tabii': 'tj-madd-tabii', ghunna: 'tj-ghunna', mushaddad: 'tj-ghunna', qalqala: 'sf-single', ra: 'tj-ra-lam', 'lam-jalala': 'tj-ra-lam', mutamathilan: 'tj-idgham', mutajanisan: 'tj-idgham', mutaqariban: 'tj-idgham', hamza: 'wq-ibtida' }
export const skillForRule = (id) => ruleSkill[id] || (id.startsWith('madd') ? 'tj-madd-far' : 'tj-tafkhim')

export default function Tajweed() {
  const nav = useNavigate()
  const skills = useStore((s) => s.skills)
  const dot = (st) => ['aiMastery', 'humanMastery'].includes(st) ? 'bg-[var(--color-brand)]' : st === 'reinforcing' ? 'bg-[var(--color-gold)]' : ['needsPractice', 'review'].includes(st) ? 'bg-[var(--color-rose)]' : st === 'learning' ? 'bg-[var(--color-sage)]' : 'bg-[var(--color-line)]'
  return (
    <Page>
      <TopBar title="أحكام التجويد" sub="رواية حفص عن عاصم · منهج وحداتي" />
      <div className="px-5">
        <Card onClick={() => nav('/academy/timing')} className="flex items-center gap-3 !bg-[var(--color-brand)] !text-white !border-transparent"><Timer size={20} /><span className="flex-1"><span className="block font-semibold text-sm">مدرّب الأزمنة: المد والغنة</span><span className="block text-[11px] opacity-80">تصور تفاعلي يتبع سرعة قراءتك لا ثواني ثابتة</span></span><ChevronLeft size={18} /></Card>
        <div className="mt-4 flex flex-col gap-5">
          {TAJWEED_GROUPS.map((g) => (
            <section key={g.id}>
              <div className="flex items-center gap-3 mb-2"><span className="w-10 h-10 rounded-xl bg-[var(--color-surface-2)] grid place-items-center quran text-xl">{g.icon}</span><div><p className="font-semibold text-sm">{g.title}</p><p className="text-[11px] text-[var(--color-ink-3)]">{g.intro}</p></div></div>
              <div className="card divide-y divide-[var(--color-line)]">
                {g.rules.map((r) => { const st = skills[skillForRule(r.id)]?.state; return (
                  <button key={r.id} onClick={() => nav(`/academy/tajweed/${r.id}`)} className="w-full px-4 py-3 text-right flex items-center gap-3">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${dot(st)}`} />
                    <span className="flex-1"><span className="block text-sm font-medium">{r.name}</span>{r.letters && <span className="block text-[11px] text-[var(--color-ink-3)] quran">{r.letters}</span>}</span>
                    {r.beats && <Chip tone="gold">{ar(r.beats)} حركات</Chip>}
                    <ChevronLeft size={16} className="text-[var(--color-ink-3)]" />
                  </button>
                ) })}
              </div>
            </section>
          ))}
        </div>
        <p className="text-[11px] text-[var(--color-ink-3)] mt-5 leading-relaxed">المرجع: تحفة الأطفال والمقدمة الجزرية ودقائق الأداء في رواية حفص من طريق الشاطبية. المصطلحات والمحتوى بانتظار الاعتماد العلمي.</p>
      </div>
    </Page>
  )
}
