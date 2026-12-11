import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { Page } from '../components/Shell.jsx'
import { TopBar, Card, Chip, Demo } from '../components/ui.jsx'
import { CATEGORIES } from '../engines/assessment.js'
import { SKILL_BY_ID } from '../data/skills.js'
import { useStore } from '../store/useStore.js'
import { ar, cx } from '../lib/format.js'

const GROUPS = [['category', 'التصنيف'], ['letter', 'الحرف'], ['surah', 'السورة'], ['status', 'الحالة']]
const STATUS = { open: ['rose', 'مفتوح'], improving: ['amber', 'قيد التحسن'], corrected: ['sage', 'صُحّح'] }

export default function Mistakes() {
  const nav = useNavigate()
  const mistakes = useStore((s) => s.mistakes)
  const [by, setBy] = useState('category')
  const groups = useMemo(() => { const m = {}; for (const x of mistakes) { const k = by === 'category' ? CATEGORIES[x.category] : by === 'letter' ? (x.letter || 'بدون حرف') : by === 'surah' ? `سورة ${ar(x.surah)}` : STATUS[x.status][1]; (m[k] ||= []).push(x) } return m }, [mistakes, by])
  return (
    <Page>
      <TopBar title="سجل الأخطاء" sub="ذاكرة ماهر لصعوباتك المتكررة" right={<Demo>بيانات تجريبية</Demo>} />
      <div className="px-5">
        <div className="flex gap-1 bg-[var(--color-surface-2)] p-1 rounded-full">{GROUPS.map(([k, v]) => <button key={k} onClick={() => setBy(k)} className={cx('flex-1 py-1.5 rounded-full text-xs font-medium', by === k ? 'bg-[var(--color-surface)] shadow-sm' : 'text-[var(--color-ink-3)]')}>{v}</button>)}</div>
        {Object.entries(groups).map(([g, items]) => (
          <section key={g} className="mt-5">
            <p className="text-xs font-semibold text-[var(--color-ink-3)] mb-2 flex items-center gap-2">{by === 'letter' && g.length === 1 ? <span className="quran text-lg">{g}</span> : g} <span className="tabular">· {ar(items.length)}</span></p>
            <div className="flex flex-col gap-2">
              {items.sort((a, b) => b.count * b.confidence - a.count * a.confidence).map((m) => (
                <Card key={m.id} onClick={() => nav(`/mastery/skill/${m.skill}`)}>
                  <div className="flex items-start gap-3">
                    <span className="w-10 h-10 rounded-xl bg-[var(--color-surface-2)] grid place-items-center quran text-xl shrink-0">{m.letter || '•'}</span>
                    <div className="flex-1 min-w-0"><p className="text-sm font-medium leading-snug">{m.title}</p><p className="text-[11px] text-[var(--color-ink-3)] mt-0.5">{CATEGORIES[m.category]} · «{m.word}» · سورة {ar(m.surah)} · المهارة: {SKILL_BY_ID[m.skill]?.name}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5"><Chip tone={STATUS[m.status][0]} className="!text-[10px]">{STATUS[m.status][1]}</Chip><Chip className="!text-[10px]">تكرر {ar(m.count)}×</Chip><Chip className="!text-[10px]">ثقة {ar(Math.round(m.confidence * 100))}٪</Chip></div>
                      <div className="mt-2 flex items-center gap-1">{m.history.map((h, i) => <span key={i} title={`${h[0]} — ${h[1]}`} className={cx('h-2 flex-1 rounded-full', h[1] === 'رُصد' ? 'bg-[var(--color-rose)]/70' : h[1] === 'تحسن' ? 'bg-[var(--color-amber)]/80' : 'bg-[var(--color-brand)]')} />)}</div>
                      <p className="text-[10px] text-[var(--color-ink-3)] mt-1">{m.history[0][0]} ← {m.history.at(-1)[0]}</p>
                    </div>
                    <ChevronLeft size={16} className="text-[var(--color-ink-3)] mt-1" />
                  </div>
                </Card>
              ))}
            </div>
          </section>
        ))}
        <p className="text-[11px] text-[var(--color-ink-3)] mt-5 mb-4 leading-relaxed">لا يُعاد اختبار المثال المحفوظ نفسه؛ يُتحقق من انتقال المهارة بسياقات قرآنية مختلفة. الملاحظات منخفضة الثقة لا تُسجَّل هنا.</p>
      </div>
    </Page>
  )
}
