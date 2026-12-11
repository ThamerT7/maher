import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Moon, Sun, Mic, Trash2, Globe, Bell, UserCheck, ShieldCheck, RotateCcw, Type, ChevronLeft, Ear, FlaskConical } from 'lucide-react'
import { Page } from '../components/Shell.jsx'
import { TopBar, Card, Chip, Demo } from '../components/ui.jsx'
import { Monogram } from '../components/Brand.jsx'
import { useTheme } from '../hooks/useTheme.js'
import { useStore } from '../store/useStore.js'
import { useAsrStatus } from '../lib/asrStatus.js'
import { LEVELS, RECITERS } from '../data/skills.js'
import { ar, cx } from '../lib/format.js'

const Toggle = ({ on, onChange }) => <button onClick={() => onChange(!on)} className={cx('w-11 h-6 rounded-full relative transition shrink-0', on ? 'bg-[var(--color-brand)]' : 'bg-[var(--color-line)]')}><span className={cx('absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all', on ? 'right-0.5' : 'right-[22px]')} /></button>
const Row = ({ icon: Icon, title, sub, right, onClick }) => <div onClick={onClick} className={cx('flex items-center gap-3 py-3', onClick && 'cursor-pointer')}><span className="w-9 h-9 rounded-xl bg-[var(--color-surface-2)] grid place-items-center text-[var(--color-ink-2)]"><Icon size={17} /></span><div className="flex-1"><p className="text-sm font-medium">{title}</p>{sub && <p className="text-[11px] text-[var(--color-ink-3)]">{sub}</p>}</div>{right}</div>

export default function Settings() {
  const asr = useAsrStatus()
  const nav = useNavigate()
  const [theme, setTheme] = useTheme()
  const { profile, setProfile, setConsent, resetAll } = useStore()
  const [deleted, setDeleted] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  return (
    <Page>
      <TopBar title="الملف والإعدادات" />
      <div className="px-5">
        <Card className="flex items-center gap-3"><Monogram size={48} /><div className="flex-1"><p className="font-semibold">{profile.name}</p><p className="text-[11px] text-[var(--color-ink-3)]">{LEVELS.find((l) => l.id === profile.level)?.label} · {ar(profile.dailyMinutes)} دقائق يومياً</p></div><button onClick={() => nav('/onboarding')} className="text-xs text-[var(--color-brand)]">تعديل</button></Card>

        <p className="text-xs font-semibold text-[var(--color-ink-3)] mt-5 mb-1">المظهر والقراءة</p>
        <Card className="divide-y divide-[var(--color-line)] !py-1">
          <Row icon={theme === 'dark' ? Moon : Sun} title="الوضع الليلي" sub="يتبع النظام افتراضياً" right={<Toggle on={theme === 'dark'} onChange={(v) => setTheme(v ? 'dark' : 'light')} />} />
          <Row icon={Type} title="حجم خط المصحف" sub={`×${ar(profile.fontScale.toFixed(2))} — مناسب لكبار السن حتى ×١٫٦`} right={<input type="range" min="0.8" max="1.6" step="0.05" value={profile.fontScale} onChange={(e) => setProfile({ fontScale: Number(e.target.value) })} className="w-24" />} />
          <Row icon={Globe} title="القارئ" sub={RECITERS.find((r) => r.id === profile.reciter)?.name} right={<select value={profile.reciter} onChange={(e) => setProfile({ reciter: e.target.value })} className="text-xs bg-[var(--color-surface-2)] rounded-lg px-2 py-1.5 outline-none">{RECITERS.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>} />
          <Row icon={Globe} title="لغة الشرح" sub="العربية · مُهيّأ للإنجليزية والأردية والإندونيسية" right={<Chip>العربية</Chip>} />
        </Card>

        <p className="text-xs font-semibold text-[var(--color-ink-3)] mt-5 mb-1">الخصوصية والتسجيلات</p>
        <Card className="divide-y divide-[var(--color-line)] !py-1">
          <Row icon={Mic} title="إذن الميكروفون" sub="يُطلب من المتصفح عند كل تسجيل أول" right={<Toggle on={profile.consent.mic} onChange={(v) => setConsent({ mic: v })} />} />
          <Row icon={Ear} title="التتبع المباشر للكلمات" sub={asr.ok ? `يُرسل صوتك أثناء القراءة إلى خادم ماهر (محرك ${asr.engine?.name || "ماهر"}؛ نموذج مفتوح مخصّص لتلاوة القرآن (${asr.engine?.model || "quran-asr-tiny"}، رخصة ${asr.engine?.license || "MIT"})) ويعود النص فقط؛ لا يُحفظ الصوت. بدونه لا يُقيَّم شيء.` : "يستخدم محرك التعرّف في متصفحك (Apple/Google)؛ قد يُرسل المتصفح الصوت إلى مزوّده. بدونه لا يُقيَّم شيء."} right={<Toggle on={profile.consent.speech !== false} onChange={(v) => setConsent({ speech: v })} />} />
          <Row icon={FlaskConical} title="أمثلة تحليل المخارج (توضيحية)" sub="تُعرض موسومة «محاكاة» بعد تلاوة متحقَّق منها، لتمثيل ما سيضيفه محرك معتمد" right={<Toggle on={profile.demoMode !== false} onChange={(v) => setProfile({ demoMode: v })} />} />
          <Row icon={ShieldCheck} title="الاحتفاظ بالتسجيلات" sub="مدة بقاء تسجيلاتك" right={<select value={profile.consent.retain} onChange={(e) => setConsent({ retain: e.target.value })} className="text-xs bg-[var(--color-surface-2)] rounded-lg px-2 py-1.5 outline-none"><option value="session">الجلسة فقط</option><option value="week">أسبوع</option><option value="keep">حتى أحذفها</option></select>} />
          <Row icon={UserCheck} title="مشاركة التسجيلات مع المعلّمين" sub="لكل تسجيل موافقة مستقلة" right={<Toggle on={profile.consent.share} onChange={(v) => setConsent({ share: v })} />} />
          <Row icon={ShieldCheck} title="المساهمة في تحسين النماذج" sub="مغلق افتراضياً — صوتك لك" right={<Toggle on={profile.consent.train} onChange={(v) => setConsent({ train: v })} />} />
          <Row icon={Trash2} title="حذف كل التسجيلات" sub={deleted ? 'تم الحذف' : 'لا يمكن التراجع'} right={<button onClick={() => setDeleted(true)} className="btn btn-ghost !py-1.5 text-xs text-[var(--color-rose)]">حذف</button>} />
        </Card>

        <p className="text-xs font-semibold text-[var(--color-ink-3)] mt-5 mb-1">التنبيهات والمعلّم</p>
        <Card className="divide-y divide-[var(--color-line)] !py-1">
          <Row icon={Bell} title="تذكير لطيف يومي" sub="بلا إلحاح ولا سلاسل تحفيزية" right={<Toggle on onChange={() => {}} />} />
          <Row icon={UserCheck} title="خدمات المعلّم البشري" sub="مراجعات، جلسات مباشرة، تأكيد المهارات" right={<ChevronLeft size={16} className="text-[var(--color-ink-3)]" />} onClick={() => nav('/teacher')} />
        </Card>

        <p className="text-xs font-semibold text-[var(--color-ink-3)] mt-5 mb-1">النسخة التوضيحية</p>
        <Card>
          <p className="text-xs text-[var(--color-ink-2)] leading-relaxed">نص المصحف: حفص العثماني (Tanzil عبر alquran.cloud). الصوت: تسجيلات موثّقة لقرّاء معتمدين، وكلمة بكلمة من Quran.com. تقييم النطق محاكى بالكامل ومُعلَّم في كل موضع. المحتوى العلمي أولي بانتظار الاعتماد.</p>
          <div className="mt-3 flex gap-2 flex-wrap"><Demo>تحليل محاكى</Demo><Chip>v0.1 نموذج أولي</Chip></div>
          {!confirmReset ? <button onClick={() => setConfirmReset(true)} className="btn btn-ghost w-full mt-3 text-xs"><RotateCcw size={14} /> إعادة ضبط العرض التوضيحي</button> : <div className="mt-3 flex gap-2"><button onClick={() => { resetAll(); nav('/') }} className="btn btn-primary flex-1 text-xs !bg-[var(--color-rose)]">نعم، امسح كل شيء</button><button onClick={() => setConfirmReset(false)} className="btn btn-ghost flex-1 text-xs">إلغاء</button></div>}
        </Card>
        <p className="text-center text-[11px] text-[var(--color-ink-3)] mt-6 mb-4 display text-base">مَاهِر — اقرأ كما أُنزل</p>
      </div>
    </Page>
  )
}
