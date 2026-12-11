import React, { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Headphones, Info } from 'lucide-react'
import { TopBar, Demo, Chip } from '../components/ui.jsx'
import QuranText from '../components/QuranText.jsx'
import RecordPanel from '../components/RecordPanel.jsx'
import AudioButton from '../components/AudioButton.jsx'
import LiveStrip from '../components/LiveStrip.jsx'
import SpeechConsent from '../components/SpeechConsent.jsx'
import { useSurah } from '../hooks/useSurah.js'
import { useLiveRecitation } from '../hooks/useLiveRecitation.js'
import { ayahAudioUrl } from '../lib/quran.js'
import { assessRecitation } from '../engines/assessment.js'
import { useStore } from '../store/useStore.js'
import { ar, cx } from '../lib/format.js'

const PASSAGES = [
  { surah: 1, title: 'سورة الفاتحة', skills: ['سلامة الكلمات', 'الوتيرة', 'التباس الحروف (أولي)'], ayahs: [1, 7] },
  { surah: 112, title: 'سورة الإخلاص', skills: ['القلقلة', 'الغنة', 'مد الصلة'], ayahs: [1, 4], optional: true },
  { surah: 113, title: 'سورة الفلق', skills: ['الإخفاء', 'مد اللين', 'التفخيم'], ayahs: [1, 5], optional: true },
]
const EMPTY = []

export default function Assessment() {
  const nav = useNavigate()
  const profile = useStore((s) => s.profile)
  const recordAssessment = useStore((s) => s.recordAssessment)
  const [phase, setPhase] = useState('intro') // intro | record | analyzing
  const p = PASSAGES[0]
  const surah = useSurah(p.surah)
  const consent = profile.consent.speech
  const live = useLiveRecitation(surah?.ayahs || EMPTY, { enabled: consent !== false })
  const liveRef = useRef(live); liveRef.current = live
  const [stopSignal, setStopSignal] = useState(0)
  const [recording, setRecording] = useState(false)
  const finishing = useRef(false)

  const finish = async () => {
    if (finishing.current) return
    finishing.current = true
    setStopSignal((x) => x + 1)
    setPhase('analyzing')
    await liveRef.current.speech.stop()
    await new Promise((r) => setTimeout(r, 200))
    const rec = liveRef.current.summary()
    const result = await assessRecitation({ surah: 1, mode: 'diagnostic', recognition: rec, demo: profile.demoMode !== false })
    recordAssessment({ ...result, surah: 1 })
    nav('/assessment/results', { replace: true })
  }
  // إنهاء تلقائي عند الوصول إلى آخر كلمة في السورة
  useEffect(() => { if (live.done && recording) { const t = setTimeout(finish, 1200); return () => clearTimeout(t) } }, [live.done, recording])

  if (phase === 'intro') return (
    <div className="flex-1 flex flex-col">
      <TopBar to="/onboarding" />
      <div className="flex-1 overflow-y-auto px-6 pb-6 stagger">
        <p className="eyebrow">التقييم التشخيصي</p>
        <h1 className="text-2xl font-semibold mt-1 leading-snug">لنسمعك أولاً، {profile.name}</h1>
        <p className="text-sm text-[var(--color-ink-2)] mt-2 leading-relaxed">ثلاث دقائق تقرأ فيها سورة الفاتحة بسرعتك المعتادة. ليس امتحاناً؛ هو نقطة البداية التي نبني عليها خطتك.</p>
        <div className="mt-6 flex flex-col gap-3">
          {PASSAGES.map((x, i) => (
            <div key={x.surah} className={cx('card p-4 flex items-center gap-3', i > 0 && 'opacity-70')}>
              <span className="w-10 h-10 rounded-xl bg-[var(--color-surface-2)] grid place-items-center quran text-lg">{ar(x.surah)}</span>
              <div className="flex-1"><p className="font-medium text-sm">{x.title}{x.optional && <span className="text-[var(--color-ink-3)] font-normal"> · اختياري</span>}</p><p className="text-[11px] text-[var(--color-ink-3)] mt-0.5">يقيس: {x.skills.join('، ')}</p></div>
            </div>
          ))}
        </div>
        <div className="mt-6 flex items-start gap-2 text-xs text-[var(--color-ink-2)] bg-[var(--color-surface-2)] rounded-2xl p-3"><Info size={16} className="shrink-0 mt-0.5" /><span>ما يُقاس فعلاً: مطابقة كلماتك لنص المصحف عبر التعرّف الصوتي، ووتيرة القراءة، والتباس الحروف الذي يظهر في النص المسموع. تحليل المخارج والتجويد يُعرض كأمثلة توضيحية موسومة، ولا يُحكم على تلاوة لم تُسمع.</span></div>
      </div>
      <div className="px-6 pb-8 flex flex-col gap-2">
        <button className="btn btn-primary w-full" onClick={() => setPhase('record')}>ابدأ بسورة الفاتحة</button>
        <button className="btn btn-ghost w-full text-sm" onClick={() => nav('/home')}>لاحقاً</button>
      </div>
    </div>
  )

  if (phase === 'analyzing') return (
    <div className="flex-1 grid place-items-center px-8 text-center">
      <div>
        <div className="mx-auto w-20 h-20 rounded-full border-2 border-[var(--color-line)] border-t-[var(--color-gold)] animate-spin" />
        <p className="mt-6 font-semibold">نحاذي ما سمعناه مع نص المصحف…</p>
        <p className="text-sm text-[var(--color-ink-3)] mt-1">كلمة كلمة، ثم الوتيرة</p>
      </div>
    </div>
  )

  return (
    <div className="flex-1 flex flex-col">
      <TopBar title={p.title} sub="اقرأ السورة كاملة بسرعتك المعتادة" to="/assessment" right={live.speech.state === 'listening' ? <Chip tone="brand" className="!text-[10px]">تتبع مباشر</Chip> : null} />
      <div className="flex-1 overflow-y-auto px-5">
        <div className="card p-5 mt-2 pattern">
          {surah ? <QuranText ayahs={surah.ayahs} scale={0.95} flags={live.flags} active={live.active} highlightAyah={live.currentAyah} /> : <div className="skeleton h-40 rounded-xl" />}
        </div>
        <div className="mt-3 flex items-start gap-2 text-xs text-[var(--color-ink-3)]">
          <div className="flex items-center gap-2 shrink-0"><Headphones size={14} /> <span>تريد سماعها أولاً؟</span>{surah && <AudioButton size="sm" tone="soft" url={ayahAudioUrl(profile.reciter, surah.ayahs[0].g)} label="استماع" />}</div>
        </div>
        <div className="mt-3"><LiveStrip live={live} consent={consent} /></div>
        {live.speech.state === 'listening' && <p className="mt-2 text-[11px] text-[var(--color-ink-3)] flex items-center gap-2"><span className="inline-block w-3 h-[2px] bg-[var(--color-rose)] rounded" /> خط أحمر: كلمة لم تصل <span className="inline-block w-3 h-[3px] bg-[var(--color-amber)] rounded ms-2" /> كهرماني: غير واضحة</p>}
      </div>
      <div className="px-6 pb-6 pt-3">
        {consent === undefined && live.speech.supported ? (
          <SpeechConsent />
        ) : (
          <>
            <RecordPanel
              onPress={() => { if (consent !== false) live.speech.start() }}
              onStopPress={() => live.speech.stop()}
              onRecordingChange={(on) => setRecording(on)}
              onDone={(b) => { if (b === null) finish() }}
              stopSignal={stopSignal}
              hint="اضغط للبدء ثم اقرأ الفاتحة كاملة"
            />
            <button className="btn btn-primary w-full mt-4" onClick={finish}>انتهيت — حلّل تلاوتي</button>
          </>
        )}
      </div>
    </div>
  )
}
