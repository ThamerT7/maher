import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Send, Clock, Mic, FileAudio, ShieldCheck, Video, CheckCircle2 } from 'lucide-react'
import { Page } from '../components/Shell.jsx'
import { TopBar, Card, Chip, Demo, Sheet } from '../components/ui.jsx'
import { useStore } from '../store/useStore.js'
import { ar, cx } from '../lib/format.js'

const TEACHERS = [
  { id: 't1', name: 'الشيخ عبد الرحمن', gender: 'm', q: 'إجازة بالسند المتصل في رواية حفص · ١٢ سنة تدريساً', spec: 'المخارج والصفات', next: 'غداً ٨ م' },
  { id: 't2', name: 'الأستاذة مريم', gender: 'f', q: 'إجازة في القراءات العشر · معلمة نساء وأطفال', spec: 'تأسيس القراءة والتجويد', next: 'اليوم ٦ م' },
  { id: 't3', name: 'الشيخ يوسف', gender: 'm', q: 'إجازة حفص وشعبة · مدرّس بمعهد القراءات', spec: 'الوقف والابتداء والأداء', next: 'الخميس' },
]
const REVIEWS = [
  { id: 'r1', teacher: 'الأستاذة مريم', at: '2026-11-14', surah: 'الفلق', status: 'done', notes: [{ t: '0:04', text: 'القاف في «ٱلْفَلَقِ» الآن من أقصى اللسان — أحسنتِ، أكّدت الإتقان.', ok: true }, { t: '0:11', text: 'الإخفاء في «مِن شَرِّ»: اللسان ما زال يلامس اللثة. أبعديه قليلاً.', ok: false }], verified: ['mk-lisan-aqsa'] },
  { id: 'r2', teacher: 'الشيخ عبد الرحمن', at: '2026-11-29', surah: 'الفاتحة', status: 'pending', notes: [] },
]

export default function Teacher() {
  const nav = useNavigate()
  const { profile, setConsent } = useStore()
  const [sheet, setSheet] = useState(null)
  const [sent, setSent] = useState(false)
  const [agree, setAgree] = useState(profile.consent.share)
  return (
    <Page>
      <TopBar title="مراجعة معلّم" sub="التلقي والمشافهة أصل، والذكاء الاصطناعي مساعد" />
      <div className="px-5">
        <Card className="!bg-[var(--color-surface-2)] !border-transparent"><p className="text-sm leading-relaxed">يعرض ماهر ما لا يستطيع تقييمه بثقة على معلّم مجاز، ويُعتمد «الإتقان المؤكد بشرياً» فقط من معلّم. لا يُصدر ماهر إجازة آلية أبداً.</p></Card>

        <p className="text-sm font-semibold mt-5 mb-2">أرسل تسجيلاً للمراجعة</p>
        <Card>
          <div className="flex items-center gap-3"><span className="w-10 h-10 rounded-xl bg-[var(--color-surface-2)] grid place-items-center"><FileAudio size={18} /></span><div className="flex-1"><p className="text-sm font-medium">آخر تلاوة: سورة الفاتحة</p><p className="text-[11px] text-[var(--color-ink-3)]">٠:٥٢ · ملاحظتان غير مؤكدتين من التقييم الآلي</p></div></div>
          <label className="mt-3 flex items-start gap-2 text-xs cursor-pointer"><input type="checkbox" checked={agree} onChange={(e) => { setAgree(e.target.checked); setConsent({ share: e.target.checked }) }} className="mt-0.5 accent-[var(--color-brand)]" /><span>أوافق على مشاركة هذا التسجيل مع المعلّم المختار لغرض المراجعة فقط. لن يُستخدم لتدريب نماذج. يمكنني حذفه في أي وقت.</span></label>
          <button disabled={!agree || sent} onClick={() => setSent(true)} className="btn btn-primary w-full mt-3 text-sm">{sent ? <><CheckCircle2 size={16} /> أُرسل — بانتظار المراجعة</> : <><Send size={16} /> أرسل للمراجعة</>}</button>
        </Card>

        <p className="text-sm font-semibold mt-5 mb-2">معلّمون مجازون</p>
        <div className="flex flex-col gap-2">{TEACHERS.map((t) => <Card key={t.id} onClick={() => setSheet(t)} className="flex items-center gap-3"><span className={cx('w-12 h-12 rounded-2xl grid place-items-center text-lg font-semibold text-white', t.gender === 'f' ? 'bg-[var(--color-sage)]' : 'bg-[var(--color-brand)]')}>{t.name.split(' ').at(-1)[0]}</span><div className="flex-1 min-w-0"><p className="text-sm font-medium">{t.name}</p><p className="text-[11px] text-[var(--color-ink-3)] truncate">{t.q}</p><div className="flex gap-1.5 mt-1.5"><Chip className="!text-[10px]">{t.spec}</Chip><Chip tone="sage" className="!text-[10px]"><Clock size={10} /> {t.next}</Chip></div></div></Card>)}</div>
        <Demo className="mt-2 inline-block">أسماء وبيانات توضيحية</Demo>

        <p className="text-sm font-semibold mt-5 mb-2">سجل المراجعات</p>
        <div className="flex flex-col gap-2">
          {REVIEWS.map((r) => (
            <Card key={r.id}>
              <div className="flex items-center gap-2"><span className="flex-1 text-sm font-medium">{r.surah} · {r.teacher}</span><Chip tone={r.status === 'done' ? 'sage' : 'amber'}>{r.status === 'done' ? 'تمت' : 'قيد المراجعة'}</Chip></div>
              <p className="text-[11px] text-[var(--color-ink-3)]">{r.at}</p>
              {r.notes.length > 0 && <ul className="mt-3 flex flex-col gap-2">{r.notes.map((n) => <li key={n.t} className="flex gap-2 text-sm"><span className="chip tabular !text-[10px] shrink-0 h-fit">{ar(n.t)}</span><span className={cx('leading-relaxed', n.ok ? 'text-[var(--color-ink)]' : 'text-[var(--color-ink)]')}>{n.text}</span><button className="w-7 h-7 rounded-full bg-[var(--color-surface-2)] grid place-items-center shrink-0" aria-label="ملاحظة صوتية"><Mic size={12} /></button></li>)}</ul>}
              {r.verified?.length > 0 && <div className="mt-3 flex items-center gap-1.5 text-xs text-[var(--color-brand)] dark:text-[#9CCDB9]"><ShieldCheck size={14} /> أكّد المعلّم إتقان: أقصى اللسان (ق ك)</div>}
            </Card>
          ))}
        </div>
        <Card className="mt-3 mb-4 flex items-center gap-3"><Video size={18} className="text-[var(--color-brand)] dark:text-[#9CCDB9]" /><div className="flex-1"><p className="text-sm font-medium">جلسة تلاوة مباشرة</p><p className="text-[11px] text-[var(--color-ink-3)]">قراءة على معلّم عبر الفيديو · قريباً</p></div><Chip>مستقبلاً</Chip></Card>
      </div>
      <Sheet open={!!sheet} onClose={() => setSheet(null)} title={sheet?.name}>
        {sheet && <div><p className="text-sm">{sheet.q}</p><p className="text-xs text-[var(--color-ink-3)] mt-1">التخصص: {sheet.spec}</p><div className="mt-4 flex flex-col gap-2"><button onClick={() => setSheet(null)} className="btn btn-primary text-sm">اختر للمراجعة</button><button className="btn btn-ghost text-sm">احجز جلسة مباشرة · {sheet.next}</button></div></div>}
      </Sheet>
    </Page>
  )
}
