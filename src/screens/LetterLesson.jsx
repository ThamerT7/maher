import React, { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, Mic, GitCompare, AlertTriangle, CheckCircle2 } from 'lucide-react'
import { Page } from '../components/Shell.jsx'
import { TopBar, Chip, Card, Section, StateChip, Demo } from '../components/ui.jsx'
import Mouth from '../components/Mouth.jsx'
import AudioButton from '../components/AudioButton.jsx'
import RecordPanel from '../components/RecordPanel.jsx'
import { letter as L, POINTS, AREAS, SIFAT_NAMES, PAIRS } from '../data/letters.js'
import { lessonForSkill } from '../data/lessons.js'
import { letterSkill } from './Makharij.jsx'
import { assessWord } from '../engines/assessment.js'
import { useStore } from '../store/useStore.js'
import { loadAyah, locate, wordAudioUrl } from '../lib/quran.js'
import { ar, cx } from '../lib/format.js'

// مواضع موثقة لأمثلة الحروف — للصوت كلمة بكلمة (تُحسب آلياً عند الفتح)
const EXAMPLE_REFS = { 'ٱلْمَغْضُوبِ': '1:7', 'ٱلضَّآلِّينَ': '1:7', 'وَٱلضُّحَىٰ': '93:1', 'ضَرَبَ': '16:75', 'ٱلْحَمْدُ': '1:2', 'ٱلرَّحِيمِ': '1:1', 'رَبِّ': '1:2', 'غَيْرِ': '1:7', 'إِيَّاكَ': '1:5', 'نَعْبُدُ': '1:5', 'نَسْتَعِينُ': '1:5', 'ٱلصِّرَٰطَ': '1:6', 'صِرَٰطَ': '1:7', 'ٱلْعَٰلَمِينَ': '1:2', 'أَنْعَمْتَ': '1:7', 'ٱهْدِنَا': '1:6', 'عَلَيْهِمْ': '1:7', 'ٱلْمُسْتَقِيمَ': '1:6', 'بِسْمِ': '1:1', 'لِلَّهِ': '1:2', 'ٱلدِّينِ': '1:4', 'يَوْمِ': '1:4', 'ٱلرَّحْمَٰنِ': '1:1', 'وَلَا': '1:7', 'ٱلَّذِينَ': '1:7', 'قُلْ': '112:1', 'أَحَدٌ': '112:1', 'ٱلْفَلَقِ': '113:1', 'خَلَقَ': '113:2', 'شَرِّ': '113:2', 'ثُمَّ': '102:4', 'كُفُوًا': '112:4', 'مَلِكِ': '114:2', 'ٱلنَّاسِ': '114:1', 'ٱلْوَسْوَاسِ': '114:4', 'ٱلْخَنَّاسِ': '114:4', 'ٱلْجِنَّةِ': '114:6', 'خَوْفٍ': '106:4', 'جَآءَ': '110:1', 'هُوَ': '112:1', 'ٱلَّذِى': '114:5', 'فِى': '114:5', 'ٱلْفِيلِ': '105:1', 'وَإِيَّاكَ': '1:5', 'أَعُوذُ': '113:1', 'إِنَّ': '108:3', 'غَاسِقٍ': '113:3', 'تَبَّتْ': '111:1', 'ٱلْبَيْتِ': '106:3', 'شَانِئَكَ': '108:3', 'ٱلشِّتَآءِ': '106:2', 'ٱلْحَدِيثِ': '12:111', 'سِجِّيلٍ': '105:4', 'ٱلصَّٰلِحَٰتِ': '103:3', 'زُلْزِلَتِ': '99:1', 'رِزْقًا': '2:22', 'ظُلِمُوا': '22:39', 'ٱلظَّٰلِمِينَ': '2:258', 'عَظِيمٌ': '2:7', 'طَيْرًا': '105:3', 'ٱلطَّارِقِ': '86:1', 'يُولَدْ': '112:3', 'ذَلِكَ': '2:2', 'يُزَكِّيهِمْ': '2:129', 'ثَلَٰثَةَ': '2:196', 'قَالَ': '2:30' }

function useWordAudio(word) {
  const [url, setUrl] = useState(null)
  React.useEffect(() => { let ok = true; setUrl(null); const ref = EXAMPLE_REFS[word]; if (!ref) return; loadAyah(ref).then(({ ayah }) => { if (!ok || !ayah) return; const loc = locate(ayah.t, word); if (loc) setUrl(wordAudioUrl(Number(ref.split(':')[0]), ayah.n, loc.i)) }); return () => { ok = false } }, [word])
  return url
}
const Example = ({ w, big }) => { const url = useWordAudio(w); return <div className={cx('card flex items-center gap-3 px-3 py-2', big && 'py-3')}><AudioButton size="sm" tone="soft" url={url} /><span className={cx('quran', big ? 'text-2xl' : 'text-xl')}>{w}</span></div> }
export { Example, useWordAudio }

const CONTEXTS = (ch) => [[`${ch}َ`, 'مفتوح'], [`${ch}ِ`, 'مكسور'], [`${ch}ُ`, 'مضموم'], [`أَ${ch}ْ`, 'ساكن'], [`أَ${ch}ّ`, 'مشدد']]

export default function LetterLesson() {
  const { ch } = useParams()
  const nav = useNavigate()
  const l = L(ch)
  const skillId = letterSkill[l?.ch]
  const st = useStore((s) => s.skills[skillId])
  const setSkill = useStore((s) => s.setSkill)
  const lesson = lessonForSkill(skillId)
  const [tab, setTab] = useState('makhraj')
  const [attempt, setAttempt] = useState(0)
  const [fb, setFb] = useState(null)
  const [busy, setBusy] = useState(false)
  if (!l) return <Page><TopBar title="حرف" /><p className="p-6 text-sm">غير موجود</p></Page>
  const p = POINTS[l.point]
  const pairs = PAIRS.filter((x) => [x.a, x.b, x.c].includes(l.ch))
  const onRecorded = async () => { setBusy(true); const r = await assessWord({ letter: l.ch, attempt: attempt + 1 }); setAttempt(attempt + 1); setFb(r); setBusy(false); if (r.status === 'ok' && skillId) setSkill(skillId, { state: st?.state === 'unassessed' || !st ? 'learning' : st.state, confidence: Math.max(st?.confidence || 0, 0.6), evidence: (st?.evidence || 0) + 1 }) }

  return (
    <Page>
      <TopBar title={`حرف ${l.name}`} sub={`${AREAS.find((a) => a.id === p.area).name} · ${p.name.split(' مع ')[0]}`} right={st && <StateChip state={st.state} />} />
      <div className="px-5">
        <div className="card p-5 pattern text-center relative overflow-hidden">
          <span className="quran block leading-none text-[8rem] text-[var(--color-brand)] dark:text-[#9CCDB9]" style={{ textShadow: '0 20px 40px rgba(35,77,62,.18)' }}>{l.ch}</span>
          <div className="mt-2 flex flex-wrap justify-center gap-1.5">{l.sifat.map((s) => <Chip key={s} tone={['istila', 'itbaq', 'istitala', 'qalqala', 'safir', 'ghunna', 'tafashi', 'takrir', 'inhiraf'].includes(s) ? 'gold' : ''}>{SIFAT_NAMES[s]}</Chip>)}</div>
        </div>
        <div className="mt-3 flex gap-1 bg-[var(--color-surface-2)] p-1 rounded-full text-xs font-medium">
          {[['makhraj', 'المخرج'], ['sound', 'الصوت'], ['mistakes', 'الأخطاء'], ['practice', 'تدرّب']].map(([k, v]) => <button key={k} onClick={() => setTab(k)} className={cx('flex-1 py-1.5 rounded-full', tab === k ? 'bg-[var(--color-surface)] shadow-sm' : 'text-[var(--color-ink-3)]')}>{v}</button>)}
        </div>
      </div>

      {tab === 'makhraj' && (
        <div className="px-5 mt-3 stagger">
          <div className="card p-3"><Mouth point={l.point} /></div>
          <Card className="mt-3"><p className="text-xs font-semibold text-[var(--color-ink-3)]">المخرج</p><p className="text-sm font-medium mt-0.5">{p.name}</p><p className="text-xs text-[var(--color-ink-2)] mt-1 leading-relaxed">{p.desc}</p></Card>
          <Card className="mt-3"><p className="text-xs font-semibold text-[var(--color-ink-3)]">وضع اللسان والشفتين</p><p className="text-sm mt-1 leading-relaxed">{l.pos}</p></Card>
          <Card className="mt-3"><p className="text-xs font-semibold text-[var(--color-ink-3)] mb-2">الصفات</p>
            <ul className="text-sm space-y-1.5">{l.sifat.map((s) => <li key={s} className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[var(--color-gold)] mt-2 shrink-0" /><span><b className="font-medium">{SIFAT_NAMES[s]}</b> — <span className="text-[var(--color-ink-2)]">{SIFAT_DESC[s]}</span></span></li>)}</ul>
            <button onClick={() => nav('/academy/sifat')} className="text-xs text-[var(--color-brand)] mt-3 flex items-center">مستكشف الصفات <ChevronLeft size={14} /></button>
          </Card>
        </div>
      )}

      {tab === 'sound' && (
        <div className="px-5 mt-3 stagger">
          <Card><div className="flex items-center justify-between"><p className="text-xs font-semibold text-[var(--color-ink-3)]">الحرف في الحركات المختلفة</p><Demo>صوت الحرف المفرد: بانتظار تسجيل معتمد</Demo></div>
            <div className="mt-3 grid grid-cols-5 gap-2">{CONTEXTS(l.ch).map(([t, n]) => <div key={n} className="rounded-xl bg-[var(--color-surface-2)] py-3 text-center"><span className="quran text-2xl block">{t}</span><span className="text-[10px] text-[var(--color-ink-3)]">{n}</span></div>)}</div>
            <p className="text-[11px] text-[var(--color-ink-3)] mt-3 leading-relaxed">نستخدم في هذه النسخة تسجيلات موثّقة لكلمات قرآنية (كلمة بكلمة) بدل أصوات مركّبة للحرف المفرد.</p>
          </Card>
          <p className="text-xs font-semibold text-[var(--color-ink-3)] mt-5 mb-2">أمثلة قرآنية موثّقة</p>
          <div className="flex flex-col gap-2">{l.examples.map((w) => <Example key={w} w={w} big />)}</div>
        </div>
      )}

      {tab === 'mistakes' && (
        <div className="px-5 mt-3 stagger">
          <Card><p className="text-xs font-semibold text-[var(--color-ink-3)] mb-2">أخطاء شائعة</p><ul className="space-y-2">{l.mistakes.map((m) => <li key={m} className="flex items-start gap-2 text-sm"><AlertTriangle size={15} className="text-[var(--color-amber)] shrink-0 mt-0.5" /><span>{m}</span></li>)}</ul></Card>
          <Card className="mt-3"><p className="text-xs font-semibold text-[var(--color-ink-3)] mb-2">حروف مشابهة — انتبه للفرق</p><div className="flex gap-2">{l.similar.map((s) => <button key={s} onClick={() => nav(`/academy/makharij/${s}`)} className="card px-4 py-2 quran text-2xl">{s}</button>)}</div></Card>
          {pairs.length > 0 && <div className="mt-3 flex flex-col gap-2">{pairs.map((pr) => <Card key={pr.id} onClick={() => nav(`/academy/compare/${pr.id}`)} className="flex items-center gap-3"><GitCompare size={18} className="text-[var(--color-brand)] dark:text-[#9CCDB9]" /><span className="flex-1 text-sm font-medium">تمرين المقارنة: {pr.title}</span><ChevronLeft size={16} className="text-[var(--color-ink-3)]" /></Card>)}</div>}
        </div>
      )}

      {tab === 'practice' && (
        <div className="px-5 mt-3 stagger">
          <Card className="text-center">
            <p className="text-xs font-semibold text-[var(--color-ink-3)]">سجّل وقارن</p>
            <p className="quran text-4xl mt-2">{l.examples[0]}</p>
            <div className="mt-2 flex justify-center"><Example w={l.examples[0]} /></div>
            <div className="mt-4"><RecordPanel compact hint="سجّل نطقك لهذه الكلمة" onDone={(b) => b !== undefined && onRecorded()} /></div>
            {busy && <p className="text-xs text-[var(--color-ink-3)] mt-2">نقارن مع المثال… <Demo>محاكاة</Demo></p>}
            {fb && !busy && <div className={cx('mt-3 rounded-xl p-3 text-sm text-right flex gap-2', fb.status === 'ok' ? 'bg-[var(--color-sage-100)] dark:bg-[rgba(120,153,135,.2)]' : 'bg-[var(--color-amber-100)] dark:bg-[rgba(201,141,60,.18)]')}>{fb.status === 'ok' ? <CheckCircle2 size={18} className="shrink-0 text-[var(--color-brand)]" /> : <AlertTriangle size={18} className="shrink-0 text-[var(--color-amber)]" />}<span><span className="block">{fb.summary}</span><span className="block text-[11px] text-[var(--color-ink-3)] mt-1">ثقة {ar(Math.round(fb.confidence * 100))}٪ · تقييم محاكى · المحاولة {ar(attempt)}</span></span></div>}
          </Card>
          {lesson && <Card onClick={() => nav(`/lesson/${lesson.id}`)} className="mt-3 flex items-center gap-3 !bg-[var(--color-brand)] !text-white !border-transparent"><Mic size={18} /><span className="flex-1"><span className="block text-sm font-semibold">الدرس التفاعلي الكامل: {lesson.title}</span><span className="block text-[11px] opacity-80">٧ مراحل · {ar(lesson.minutes)} دقائق · تقييم عملي</span></span><ChevronLeft size={18} /></Card>}
          <p className="text-[11px] text-[var(--color-ink-3)] mt-3 leading-relaxed">التقييم العملي هنا محاكى. لا تُعدّ المهارة متقنة بمجرد مشاهدة الدرس؛ الإتقان يُثبت بالتطبيق في كلمات مختلفة ثم إعادة التقييم.</p>
        </div>
      )}
    </Page>
  )
}

const SIFAT_DESC = { hams: 'يجري النفس مع الحرف', jahr: 'ينحبس النفس', shidda: 'ينحبس الصوت تماماً', tawassut: 'يجري الصوت جزئياً', rakhawa: 'يجري الصوت', istila: 'يرتفع أقصى اللسان', istifal: 'ينخفض اللسان', itbaq: 'ينطبق اللسان على الحنك', infitah: 'يتجافى اللسان عن الحنك', idhlaq: 'خفة وسرعة في النطق', ismat: 'ثقل نسبي في النطق', safir: 'صوت يشبه الصفير', qalqala: 'نبرة قوية عند السكون', lin: 'يخرج بسهولة ولين', inhiraf: 'يميل عن مخرجه', takrir: 'يرتعد طرف اللسان — تُجتنب المبالغة', tafashi: 'ينتشر الهواء في الفم', istitala: 'يمتد الصوت على طول الحافة', ghunna: 'صوت من الخيشوم' }
