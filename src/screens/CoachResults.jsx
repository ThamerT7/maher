import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, Sparkles, ShieldQuestion, Headphones, UserCheck, Repeat, EarOff, Ear, FlaskConical } from 'lucide-react'
import { Page } from '../components/Shell.jsx'
import { TopBar, Demo, Chip, Card, Section } from '../components/ui.jsx'
import QuranText from '../components/QuranText.jsx'
import AudioButton from '../components/AudioButton.jsx'
import { useSurah } from '../hooks/useSurah.js'
import { CATEGORIES, REASONS } from '../engines/assessment.js'
import { ayahAudioUrl } from '../lib/quran.js'
import { useStore } from '../store/useStore.js'
import { ar, cx } from '../lib/format.js'

export default function CoachResults() {
  const nav = useNavigate()
  const res = useMemo(() => { try { return JSON.parse(sessionStorage.getItem('maher-last-result')) } catch { return null } }, [])
  const surah = useSurah(res?.surah || 1)
  const profile = useStore((s) => s.profile)
  const [cat, setCat] = useState('all')
  if (!res) return <Page><TopBar title="نتيجة التصحيح" /><p className="p-6 text-sm text-[var(--color-ink-3)]">لا توجد نتيجة بعد.</p></Page>
  const rec = res.recognition
  const ayahs = surah ? (res.scope === 'surah' ? surah.ayahs.slice(0, 7) : surah.ayahs.filter((a) => a.n === (res.ayah || 1))) : []
  const title = res.scope === 'word' ? `كلمة «${res.word}»` : res.scope === 'ayah' ? `آية ${ar(res.ayah || 1)}` : surah?.name || ''

  if (!res.verified) {
    const R = REASONS[res.reason] || REASONS.error
    return (
      <Page>
        <TopBar title="نتيجة التصحيح" sub={title} to="/coach" />
        <div className="px-5">
          <div className="card p-5 bg-[var(--color-surface-2)]">
            <span className="w-11 h-11 rounded-2xl bg-[var(--color-rose-100)] dark:bg-[rgba(180,101,91,.2)] grid place-items-center text-[#8E4A41] dark:text-[#E7A79F]"><EarOff size={20} /></span>
            <h2 className="text-xl font-semibold mt-3 leading-snug">{R.title}</h2>
            <p className="text-sm text-[var(--color-ink-2)] mt-1 leading-relaxed">{R.text}</p>
          </div>
          {rec && rec.heard > 0 && <Card className="mt-3"><p className="text-xs text-[var(--color-ink-3)]">سمع المحرك {ar(rec.heard)} كلمة، طابق منها {ar(rec.matched + rec.near)} من {ar(rec.total)}.</p><p className="text-sm mt-2 text-[var(--color-ink-2)]">«{rec.heardText.slice(0, 200)}{rec.heardText.length > 200 ? '…' : ''}»</p></Card>}
          <div className="mt-5 grid grid-cols-2 gap-2">
            <button onClick={() => nav('/coach')} className="btn btn-primary text-sm"><Repeat size={15} /> أعد المحاولة</button>
            <button onClick={() => nav('/teacher')} className="btn btn-ghost text-sm"><UserCheck size={15} /> مراجعة معلّم</button>
          </div>
        </div>
      </Page>
    )
  }

  const all = res.findings
  const real = all.filter((f) => f.source === 'asr'), demo = all.filter((f) => f.demo)
  const findings = all.filter((f) => cat === 'all' || f.category === cat)
  const high = real.filter((f) => f.confidence >= 0.7), low = real.filter((f) => f.confidence < 0.7)
  const flags = new Map()
  for (const f of all) if (f.i != null) { const k = `${f.ayah}:${f.i}`; flags.set(k, f.confidence >= 0.7 ? 'hard' : flags.get(k) || 'soft') }
  const clean = real.length === 0
  const headline = res.scope === 'word' ? (clean ? 'وصلت الكلمة واضحة' : real[0].title) : clean ? 'كل الكلمات وصلت كما في المصحف' : `${ar(high.length)} ${high.length === 1 ? 'كلمة مرجّحة' : 'كلمات مرجّحة'} و${ar(low.length)} تحتاج تأكيداً`

  return (
    <Page>
      <TopBar title="نتيجة التصحيح" sub={title} to="/coach" right={<Chip tone="brand" className="!text-[10px]"><Ear size={11} /> دليل سمعي</Chip>} />
      <div className="px-5">
        <div className={cx('card-brand p-5 grain', clean && '!bg-[var(--color-sage)]')}>
          <p className="text-[11px] opacity-75">خلاصة ما سُمع</p>
          <h2 className="text-xl font-semibold mt-1 leading-snug">{headline}</h2>
          <p className="text-sm opacity-85 mt-1">{res.strengths[0]?.text}{res.pace ? ` ${res.strengths[1]?.text || ''}` : ''}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="chip !bg-white/15 !border-white/20 !text-white !text-[10px]">{CATEGORIES.accuracy} ✓ مقيس</span>
            <span className="chip !bg-white/15 !border-white/20 !text-white !text-[10px]">{CATEGORIES.fluency} ✓ وتيرة</span>
            {demo.length > 0 && <span className="chip !bg-transparent !border-white/25 !text-white/70 !text-[10px]">مخارج/تجويد/أزمنة — توضيحي</span>}
            {demo.length === 0 && <span className="chip !bg-transparent !border-white/25 !text-white/60 !text-[10px]">المخارج والتجويد — غير مقيَّمة</span>}
          </div>
        </div>

        <div className="card p-4 mt-4 pattern">
          {res.scope === 'word' ? <p className={cx('quran text-5xl text-center leading-[1.8]', clean ? 'text-[var(--color-brand)]' : 'text-[var(--color-rose)]')}>{res.word}</p> : ayahs.length ? <QuranText ayahs={ayahs} scale={0.9} flags={flags} onWord={(w) => { const f = all.find((x) => x.ayah === w.ayah.n && x.i === w.i); if (f) nav(`/coach/error/${f.id}`) }} /> : <div className="skeleton h-24 rounded-xl" />}
          {res.scope !== 'word' && <div className="mt-3 flex items-center gap-2 text-[11px] text-[var(--color-ink-3)]"><span className="w-3 h-[3px] rounded bg-[var(--color-rose)]" /> مرجّحة <span className="w-3 h-[3px] rounded bg-[var(--color-amber)] ms-2" /> تحتاج تأكيداً <span className="ms-auto">اضغط على الكلمة</span></div>}
        </div>

        <div className="mt-4 flex items-center gap-2">
          {res.blob && <button className="chip"><Headphones size={13} /> تسجيلك</button>}
          {ayahs[0] && <AudioButton size="sm" tone="soft" url={ayahAudioUrl(profile.reciter, ayahs[0].g)} />}
          <span className="text-xs text-[var(--color-ink-3)]">قارن بالقارئ</span>
          <button onClick={() => nav('/teacher')} className="chip ms-auto"><UserCheck size={13} /> أرسل لمعلّم</button>
        </div>
      </div>

      <Section title="الملاحظات">
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2 -mx-5 px-5">
          <Chip onClick={() => setCat('all')} tone={cat === 'all' ? 'brand' : ''}>الكل</Chip>
          {Object.entries(CATEGORIES).map(([k, v]) => <Chip key={k} onClick={() => setCat(k)} tone={cat === k ? 'brand' : ''} className="shrink-0">{v}{all.some((f) => f.category === k) ? ` · ${ar(all.filter((f) => f.category === k).length)}` : ''}</Chip>)}
        </div>
        <div className="flex flex-col gap-2 mt-2">
          {findings.length === 0 && <p className="text-sm text-[var(--color-ink-3)] py-4 text-center">{clean && demo.length === 0 ? 'لا ملاحظات على الكلمات فيما سمعناه.' : 'لا ملاحظات في هذا التصنيف.'}</p>}
          {findings.sort((a, b) => (a.demo ? 1 : 0) - (b.demo ? 1 : 0) || (a.severity === 'major' ? -1 : 1) - (b.severity === 'major' ? -1 : 1) || b.confidence - a.confidence).map((f) => (
            <Card key={f.id} onClick={() => nav(`/coach/error/${f.id}`)} className={cx('flex items-start gap-3', f.confidence < 0.7 && 'opacity-85', f.demo && 'border-dashed')}>
              <span className={cx('w-11 h-11 rounded-xl grid place-items-center quran text-xl shrink-0', f.confidence >= 0.7 ? 'bg-[var(--color-rose-100)] text-[#8E4A41] dark:bg-[rgba(180,101,91,.2)] dark:text-[#E7A79F]' : 'bg-[var(--color-amber-100)] text-[#7A5218] dark:bg-[rgba(201,141,60,.18)] dark:text-[#EBC58A]')}>{f.letter || 'ـٰ'}</span>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm leading-snug">{f.title}</p>
                <p className="text-[11px] text-[var(--color-ink-3)] mt-0.5">{CATEGORIES[f.category]} · «{f.word}» · آية {ar(f.ayah)}</p>
                <div className="flex gap-1.5 mt-2 flex-wrap">
                  {f.demo ? <Demo>محاكاة — ليست من صوتك</Demo> : <Chip className="!text-[10px]"><Ear size={11} /> دليل سمعي</Chip>}
                  <Chip className="!text-[10px]" tone={f.confidence >= 0.7 ? 'brand' : 'amber'}>{f.confidence >= 0.7 ? 'مرجّح' : 'يحتاج تأكيداً'} {ar(Math.round(f.confidence * 100))}٪</Chip>
                  {f.improved && <Chip tone="sage" className="!text-[10px]"><Sparkles size={11} /> تحسّن مُثبت</Chip>}
                </div>
              </div>
              <ChevronLeft size={18} className="text-[var(--color-ink-3)] mt-1" />
            </Card>
          ))}
        </div>
        {low.length > 0 && <div className="mt-3 card p-3 flex items-start gap-2 text-xs text-[var(--color-ink-2)]"><ShieldQuestion size={16} className="shrink-0 text-[var(--color-amber)]" /><span>الملاحظات التي تحتاج تأكيداً لا تغيّر حالة المهارة؛ محرك التعرّف يخطئ أحياناً. أعد القراءة أو اطلب مراجعة بشرية.</span></div>}
        {demo.length > 0 && <div className="mt-3 card p-3 flex items-start gap-2 text-xs text-[var(--color-ink-2)] border-dashed"><FlaskConical size={16} className="shrink-0 text-[var(--color-amber)]" /><span>الملاحظات المتقطعة الإطار أمثلة توضيحية لتحليل المخارج والتجويد؛ ليست مستخرجة من صوتك. تُخفى من الإعدادات.</span></div>}
      </Section>

      <Section title="ما ثبت">
        <div className="flex flex-col gap-2">{res.strengths.filter((s) => !s.demo).map((s) => <div key={s.k} className="card p-3 flex gap-3 items-start"><Sparkles size={16} className="text-[var(--color-gold-600)] mt-0.5 shrink-0" /><div><p className="text-sm font-medium">{s.k}</p><p className="text-xs text-[var(--color-ink-2)]">{s.text}</p></div></div>)}</div>
      </Section>

      <div className="px-5 mt-6 grid grid-cols-2 gap-2">
        {high[0] ? <button onClick={() => nav(`/coach/error/${high[0].id}`)} className="btn btn-primary text-sm">ابدأ بالأهم</button> : <button onClick={() => nav('/coach')} className="btn btn-primary text-sm"><Repeat size={15} /> تلاوة أخرى</button>}
        <button onClick={() => nav('/coach')} className="btn btn-ghost text-sm"><Repeat size={15} /> أعد المحاولة</button>
      </div>
    </Page>
  )
}
