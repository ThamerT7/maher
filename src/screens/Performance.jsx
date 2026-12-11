import React from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { Page } from '../components/Shell.jsx'
import { TopBar, Card, Chip } from '../components/ui.jsx'
import { MARATIB } from '../data/tajweed.js'

const TOPICS = [
  ['ضبط أزمنة الحروف', 'إعطاء كل حرف زمنه: الشديد قصير، والرخو يجري، والمد بمقداره. يُضبط بالتسجيل والمقارنة.', '/academy/timing'],
  ['الطلاقة', 'الانسياب دون تلعثم أو تكرار، مع صحة الأداء. تُقاس بعدد التوقفات غير المقصودة والاسترجاعات.', '/coach'],
  ['التوازن بين السرعة وصحة الأداء', 'الإسراع المشروع لا يبتر الحروف ولا يختلس الحركات ولا يُسقط الغنن.', '/academy/timing'],
  ['تجنب التكلف والمبالغة', 'المبالغة في القلقلة أو التفخيم أو الغنة خروج عن الأداء المتلقى. الوسط هو المطلوب.', '/academy/tajweed'],
  ['الأخطاء الجلية', 'ما يُخل بالمبنى أو المعنى: تبديل حرف بحرف، أو حركة بحركة، أو زيادة/نقص حرف. تُقدَّم في التصحيح.', '/coach'],
  ['الأخطاء الخفية', 'ما يُخل بكمال الأداء دون المبنى: ترك غنة، أو قصر مد، أو ترقيق مفخم. تُعالج بعد الجلية.', '/academy/tajweed'],
  ['عادات النطق الشائعة', 'ما يتسرب من اللهجة: الجيم المصرية، القاف الهمزة، الضاد الدال، الثاء السين.', '/academy/makharij'],
]

export default function Performance() {
  const nav = useNavigate()
  return (
    <Page>
      <TopBar title="أصول التلاوة والأداء" sub="الصحة والدقة، لا الجمال الصوتي" />
      <div className="px-5">
        <Card><p className="text-sm leading-relaxed">يهتم هذا المسار بصحة الأداء ودقته، لا بجمال الصوت أو النغم. القراءة بأي مرتبة من المراتب الثلاث صحيحة إذا استوفت الأحكام.</p></Card>
        <p className="text-xs font-semibold text-[var(--color-ink-3)] mt-5 mb-2">مراتب القراءة</p>
        <div className="flex flex-col gap-2">{MARATIB.map((m) => <Card key={m.id} className="flex items-center gap-3"><span className="w-12 h-12 rounded-xl bg-[var(--color-surface-2)] grid place-items-center text-xs font-semibold tabular">×{m.speed}</span><div className="flex-1"><p className="font-medium text-sm">{m.name}</p><p className="text-[11px] text-[var(--color-ink-2)] mt-0.5 leading-relaxed">{m.desc}</p></div></Card>)}</div>
        <p className="text-xs font-semibold text-[var(--color-ink-3)] mt-5 mb-2">موضوعات المسار</p>
        <div className="card divide-y divide-[var(--color-line)]">{TOPICS.map(([t, d, to]) => <button key={t} onClick={() => nav(to)} className="w-full px-4 py-3 text-right flex items-start gap-3"><span className="flex-1"><span className="block text-sm font-medium">{t}</span><span className="block text-[11px] text-[var(--color-ink-2)] mt-0.5 leading-relaxed">{d}</span></span><ChevronLeft size={16} className="text-[var(--color-ink-3)] mt-1 shrink-0" /></button>)}</div>
        <div className="mt-4 mb-4 flex gap-2"><Chip tone="sage">الترتيل مطلوب</Chip><Chip>لا تقييم للنغم أو المقامات</Chip></div>
      </div>
    </Page>
  )
}
