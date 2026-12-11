import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Info, ChevronDown, UserCheck } from 'lucide-react'
import { Page } from '../components/Shell.jsx'
import { TopBar, Chip, Sheet } from '../components/ui.jsx'
import QuranText from '../components/QuranText.jsx'
import RecordPanel from '../components/RecordPanel.jsx'
import AudioButton from '../components/AudioButton.jsx'
import LiveStrip from '../components/LiveStrip.jsx'
import SpeechConsent from '../components/SpeechConsent.jsx'
import { useSurah, useSurahList } from '../hooks/useSurah.js'
import { useLiveRecitation } from '../hooks/useLiveRecitation.js'
import { ayahAudioUrl, wordAudioUrl, splitWords } from '../lib/quran.js'
import { assessRecitation } from '../engines/assessment.js'
import { useStore } from '../store/useStore.js'
import { ar, cx } from '../lib/format.js'

const EMPTY = []

export default function Coach() {
  const nav = useNavigate()
  const [sp] = useSearchParams()
  const surahN = Number(sp.get('surah') || 1)
  const ayahN = sp.get('ayah') ? Number(sp.get('ayah')) : null
  const wordI = sp.get('word') != null ? Number(sp.get('word')) : null
  const surah = useSurah(surahN)
  const list = useSurahList()
  const meta = list.find((s) => s.n === surahN)
  const { profile, recordAssessment, skills, logEvent } = useStore()
  const [scope, setScope] = useState(wordI != null ? 'word' : ayahN ? 'ayah' : 'surah')
  const [pick, setPick] = useState(false)
  const [phase, setPhase] = useState('ready')
  const [blob, setBlob] = useState(null)
  const [stopSignal, setStopSignal] = useState(0)
  const consent = profile.consent.speech

  const ayahs = useMemo(() => { if (!surah) return EMPTY; if (scope === 'surah') return surah.ayahs.slice(0, 7); const a = surah.ayahs.find((x) => x.n === (ayahN || 1)); return a ? [a] : EMPTY }, [surah, scope, ayahN])
  const word = wordI != null && ayahs[0] ? splitWords(ayahs[0].t)[wordI] : null
  // في نطاق الكلمة الواحدة نحاذي مع الكلمة فقط
  const target = useMemo(() => (word && ayahs[0] ? [{ ...ayahs[0], t: word }] : ayahs), [word, ayahs])
  const live = useLiveRecitation(target, { enabled: consent !== false })
  const liveRef = useRef(live); liveRef.current = live

  const analyze = async () => {
    setPhase('analyzing')
    await liveRef.current.speech.stop()
    await new Promise((r) => setTimeout(r, 200))
    logEvent({ type: 'recitation', surah: surahN, scope })
    const improved = Object.entries(skills).filter(([, v]) => ['reinforcing', 'aiMastery', 'humanMastery'].includes(v.state)).map(([k]) => k)
    const rec = liveRef.current.summary()
    const result = await assessRecitation({ surah: surahN, mode: 'free', improvedSkills: improved, recognition: rec, demo: profile.demoMode !== false && scope === 'surah' && surahN === 1 })
    if (scope === 'surah' && surahN === 1) recordAssessment({ ...result, surah: 1 })
    sessionStorage.setItem('maher-last-result', JSON.stringify({ ...result, surah: surahN, scope, ayah: ayahN, word, wordI, blob }))
    nav('/coach/results')
  }
  useEffect(() => { if (live.done && phase === 'ready') { const t = setTimeout(() => setStopSignal((x) => x + 1), 1000); return () => clearTimeout(t) } }, [live.done, phase])

  if (phase === 'analyzing') return (
    <div className="flex-1 grid place-items-center px-8 text-center">
      <div><div className="mx-auto w-20 h-20 rounded-full border-2 border-[var(--color-line)] border-t-[var(--color-gold)] animate-spin" /><p className="mt-6 font-semibold">نُحاذي ما سمعناه مع النص…</p><p className="text-sm text-[var(--color-ink-3)] mt-1">كلمة كلمة</p></div>
    </div>
  )

  return (
    <Page pad={false}>
      <TopBar title="صحّح تلاوتك" sub="تتبع مباشر لكلماتك" right={<button onClick={() => nav('/teacher')} className="chip"><UserCheck size={13} /> مراجعة معلّم</button>} />
      <div className="px-5">
        <button onClick={() => setPick(true)} className="w-full card p-3.5 flex items-center gap-3 text-right">
          <span className="w-10 h-10 rounded-xl bg-[var(--color-surface-2)] grid place-items-center quran text-lg">{ar(surahN)}</span>
          <span className="flex-1"><span className="block text-sm font-medium">{meta?.name || '…'}{scope === 'ayah' && ` · آية ${ar(ayahN || 1)}`}{scope === 'word' && ' · كلمة واحدة'}</span><span className="block text-[11px] text-[var(--color-ink-3)]">{scope === 'surah' ? 'السورة كاملة (أو أول ٧ آيات)' : scope === 'ayah' ? 'آية واحدة' : 'تدريب على كلمة'}</span></span>
          <ChevronDown size={18} className="text-[var(--color-ink-3)]" />
        </button>

        <div className="card p-5 mt-3 pattern">
          {word ? (
            <div className="text-center"><p className={cx('quran text-5xl leading-[1.8] transition-colors', live.flags.get(`${ayahs[0].n}:0`) === 'ok' && 'text-[var(--color-brand)]', live.flags.get(`${ayahs[0].n}:0`) === 'hard' && 'text-[var(--color-rose)]')}>{word}</p><div className="flex justify-center items-center gap-2 mt-2"><AudioButton size="sm" tone="soft" url={wordAudioUrl(surahN, ayahN, wordI)} /><span className="text-xs text-[var(--color-ink-3)]">استمع إلى النطق الموثّق</span></div></div>
          ) : surah ? <QuranText ayahs={ayahs} scale={0.95} flags={live.flags} active={live.active} highlightAyah={live.currentAyah} /> : <div className="skeleton h-28 rounded-xl" />}
        </div>
        <div className="mt-2 flex items-center gap-2 text-xs text-[var(--color-ink-3)]">
          {!word && ayahs[0] && <AudioButton size="sm" tone="soft" url={ayahAudioUrl(profile.reciter, ayahs[0].g)} />}
          <span>{word ? '' : 'استمع إلى القارئ أولاً إن شئت'}</span>
        </div>
        <div className="mt-3"><LiveStrip live={live} consent={consent} /></div>
      </div>

      <div className="px-6 pt-5 pb-28">
        {consent === undefined && live.speech.supported ? <SpeechConsent /> : (
          <>
            <RecordPanel hint="اضغط للبدء، ثم اقرأ بتؤدة وبسرعتك المعتادة" stopSignal={stopSignal}
              onPress={() => { if (consent !== false) live.speech.start() }}
              onStopPress={() => live.speech.stop()}
              onDone={(b) => { live.speech.stop(); setBlob(!!b); setPhase('recorded') }} />
            {phase === 'recorded' && <button className="btn btn-primary w-full mt-5 rise" onClick={analyze}>حلّل تلاوتي</button>}
          </>
        )}
        <div className="mt-5 flex items-start gap-2 text-[11px] text-[var(--color-ink-3)] leading-relaxed"><Info size={14} className="shrink-0 mt-0.5" /><span>ما يُقاس فعلاً هنا: مطابقة كلماتك لنص المصحف كما سمعها محرك التعرّف في متصفحك. تعرّف المحرك على الكلمات لا يعني صحة المخارج والتجويد؛ ذلك للمعلّم أو لمحرك معتمد لاحقاً.</span></div>
      </div>

      <Sheet open={pick} onClose={() => setPick(false)} title="ماذا تريد أن تقرأ؟">
        <div className="flex gap-1 bg-[var(--color-surface-2)] p-1 rounded-full mb-3">{[['surah', 'سورة'], ['ayah', 'آية']].map(([k, l]) => <button key={k} onClick={() => setScope(k)} className={cx('flex-1 py-1.5 rounded-full text-xs font-medium', scope === k ? 'bg-[var(--color-surface)] shadow-sm' : 'text-[var(--color-ink-3)]')}>{l}</button>)}</div>
        <ul className="card divide-y divide-[var(--color-line)] max-h-80 overflow-y-auto">
          {list.slice(0, 20).concat(list.slice(-15)).map((s) => <li key={s.n}><button onClick={() => { nav(`/coach?surah=${s.n}${scope === 'ayah' ? '&ayah=1' : ''}`); setPick(false) }} className="w-full px-4 py-3 flex items-center gap-3 text-right"><span className="text-xs tabular w-6 text-[var(--color-ink-3)]">{ar(s.n)}</span><span className="quran">{s.name}</span>{s.n !== 1 && <Chip className="ms-auto !text-[10px]">مطابقة الكلمات فقط</Chip>}</button></li>)}
        </ul>
      </Sheet>
    </Page>
  )
}
