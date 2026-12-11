import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { CheckCircle2, AlertTriangle, ChevronLeft, ChevronRight, CalendarClock, Sparkles } from 'lucide-react'
import { TopBar, Chip, Demo, Card, StateChip } from '../components/ui.jsx'
import Mouth from '../components/Mouth.jsx'
import RecordPanel from '../components/RecordPanel.jsx'
import WordRecorder from '../components/WordRecorder.jsx'
import AudioButton from '../components/AudioButton.jsx'
import { LESSONS, STAGE_NAMES } from '../data/lessons.js'
import { WAQF_SCENARIOS } from '../data/tajweed.js'
import { letter as L } from '../data/letters.js'
import { assessWord } from '../engines/assessment.js'
import { useStore } from '../store/useStore.js'
import { loadAyah, locate, wordAudioUrl, ayahAudioUrl } from '../lib/quran.js'
import { ar, cx, relDay, daysFrom } from '../lib/format.js'

/** عنصر كلمة/عبارة موثّقة مع صوتها (كلمة بكلمة أو الآية كاملة للعبارات) */
function Word({ item, big, reciter, highlight }) {
  const [d, setD] = useState(null)
  useEffect(() => { let ok = true; loadAyah(item.ref).then(({ ayah }) => { if (!ok || !ayah) return; setD({ ayah, loc: locate(ayah.t, item.w || item.word) }) }); return () => { ok = false } }, [item.ref, item.w])
  const s = Number(item.ref.split(':')[0])
  const url = d?.loc ? (d.loc.span === 1 ? wordAudioUrl(s, d.ayah.n, d.loc.i) : ayahAudioUrl(reciter, d.ayah.g)) : null
  return (
    <div className={cx('card flex items-center gap-3', big ? 'p-4' : 'px-3 py-2', highlight && 'ring-2 ring-[var(--color-gold)]')}>
      <AudioButton size={big ? 'md' : 'sm'} tone={big ? 'brand' : 'soft'} url={url} />
      <span className={cx('quran flex-1', big ? 'text-3xl' : 'text-xl')}>{item.w || item.word}</span>
      <span className="text-[10px] text-[var(--color-ink-3)] tabular">{ar(item.ref.replace(':', '؛'))}</span>
    </div>
  )
}

export default function Lesson() {
  const { id } = useParams()
  const [sp] = useSearchParams()
  const nav = useNavigate()
  const lesson = LESSONS[id]
  const { profile, lessons, skills, lessonProgress, completeLesson, logEvent } = useStore()
  const saved = lessons[id]
  const startStage = sp.get('stage') === 'master' ? 5 : saved?.stage ?? 0
  const [stage, setStage] = useState(Math.min(startStage, 6))
  const [quiz, setQuiz] = useState({ i: 0, picked: null, score: 0 })
  const [attempt, setAttempt] = useState(0)
  const [fb, setFb] = useState(null)
  const [busy, setBusy] = useState(false)
  const [masterRec, setMasterRec] = useState({})
  const [finished, setFinished] = useState(false)
  useEffect(() => { lessonProgress(id, { stage }) }, [stage])
  if (!lesson) return <div className="p-6">الدرس غير موجود</div>
  const skill = skills[lesson.skill]
  const l = lesson.letter ? L(lesson.letter) : null
  const S = STAGE_NAMES[stage]
  const items = lesson.distinguish.items || []
  const q = items[quiz.i]
  const pick = (c) => { if (quiz.picked) return; setQuiz({ ...quiz, picked: c, score: quiz.score + (c === q.answer ? 1 : 0) }) }
  const onApplied = async (heard) => { setBusy(true); const r = await assessWord({ letter: lesson.letter, attempt: attempt + 1, heard, word: lesson.apply.word }); setAttempt(attempt + 1); setFb(r); setBusy(false) }
  const [masterNote, setMasterNote] = useState(null)
  const onMaster = async (w, heard) => { if (heard == null) { setMasterRec((m) => ({ ...m, [w.w]: 'sim' })); return } const r = await assessWord({ letter: lesson.letter, heard, word: w.w }); if (r.status === 'ok') { setMasterRec((m) => ({ ...m, [w.w]: true })); setMasterNote(null) } else setMasterNote(`${w.w}: ${r.summary}`) }
  const masterDone = Object.keys(masterRec).length >= (lesson.master.words.length >= 2 ? 2 : 1)
  const finish = () => { const conf = Math.min(0.88, 0.62 + 0.08 * Object.keys(masterRec).length + 0.05 * Math.min(attempt, 2)); completeLesson({ lessonId: id, skill: lesson.skill, masteryConfidence: conf, reviewDays: lesson.retain.days }); logEvent({ type: 'lesson', id }); setFinished(true) }
  const canNext = stage === 2 ? (lesson.distinguish.scenarios || quiz.i >= items.length - 1 && quiz.picked) : stage === 3 ? !!fb : stage === 5 ? masterDone : true

  return (
    <div className="flex-1 flex flex-col">
      <TopBar title={lesson.title} sub={`${S.name} · المرحلة ${ar(stage + 1)} من ٧`} to="/academy" right={skill && <StateChip state={skill.state} />} />
      <div className="px-5 flex gap-1">{STAGE_NAMES.map((s, i) => <button key={s.id} onClick={() => i <= stage && setStage(i)} className="flex-1 flex flex-col items-center gap-1"><span className={cx('h-1.5 w-full rounded-full transition-all', i < stage ? 'bg-[var(--color-brand)]' : i === stage ? 'bg-[var(--color-gold)]' : 'bg-[var(--color-line)]')} /><span className={cx('text-[9px]', i === stage ? 'text-[var(--color-ink)] font-semibold' : 'text-[var(--color-ink-3)]')}>{s.name}</span></button>)}</div>

      <div className="flex-1 overflow-y-auto px-5 pt-4 pb-6" key={stage}>
        {stage === 0 && (
          <div className="stagger">
            {l && <div className="card p-3 pattern"><Mouth point={l.point} compact /></div>}
            <h2 className="text-lg font-semibold mt-4 leading-snug">{lesson.understand.lead}</h2>
            <ol className="mt-4 flex flex-col gap-2">{lesson.understand.points.map((p, i) => <li key={i} className="card p-3 flex gap-3 text-sm"><span className="w-6 h-6 rounded-full bg-[var(--color-brand)] text-white text-xs grid place-items-center shrink-0">{ar(i + 1)}</span><span className="leading-relaxed">{p}</span></li>)}</ol>
            <Card className="mt-3 !bg-[var(--color-surface-2)] !border-transparent"><p className="text-xs font-semibold text-[var(--color-ink-3)]">للمقارنة</p><p className="text-sm mt-1 leading-relaxed">{lesson.understand.contrast}</p></Card>
          </div>
        )}
        {stage === 1 && (
          <div className="stagger">
            <p className="text-sm text-[var(--color-ink-2)] leading-relaxed">استمع إلى الأمثلة الموثّقة مرات عدة. ركّز على {l ? `حرف ${l.name}` : 'موضع الحكم'} وحده.</p>
            <div className="mt-4 flex flex-col gap-2">{lesson.listen.words.map((w) => <Word key={w.w} item={w} big reciter={profile.reciter} />)}</div>
            <p className="text-[11px] text-[var(--color-ink-3)] mt-3">الصوت: تسجيلات موثّقة كلمة بكلمة؛ العبارات بصوت القارئ المختار.</p>
          </div>
        )}
        {stage === 2 && (lesson.distinguish.scenarios ? (
          <div className="stagger"><p className="text-sm text-[var(--color-ink-2)]">ميّز موضع الوقف الصحيح من السياق.</p>{WAQF_SCENARIOS.slice(0, 2).map((sc) => <Card key={sc.id} className="mt-3"><p className="text-sm font-medium leading-relaxed">{sc.prompt}</p><div className="mt-2 flex flex-col gap-1.5">{sc.options.map((o, k) => <button key={o} onClick={() => setQuiz((z) => ({ ...z, [sc.id]: k }))} className={cx('text-right rounded-xl border px-3 py-2 text-xs', quiz[sc.id] == null ? 'border-[var(--color-line)]' : k === sc.answer ? 'bg-[var(--color-sage-100)] border-[var(--color-sage)]' : k === quiz[sc.id] ? 'bg-[var(--color-rose-100)] border-[var(--color-rose)]' : 'border-[var(--color-line)] opacity-50')}>{o}</button>)}</div>{quiz[sc.id] != null && <p className="text-[11px] text-[var(--color-ink-2)] mt-2 leading-relaxed">{sc.why}</p>}</Card>)}</div>
        ) : (
          <div className="stagger">
            <div className="flex items-center justify-between"><p className="text-sm text-[var(--color-ink-2)]">{lesson.distinguish.prompt}</p><Chip tone="brand">{ar(quiz.score)}/{ar(items.length)}</Chip></div>
            <div className="mt-4"><Word item={q} big reciter={profile.reciter} /></div>
            <div className="mt-4 grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(4, lesson.distinguish.choices.length)}, 1fr)` }}>{lesson.distinguish.choices.map((c) => <button key={c} onClick={() => pick(c)} className={cx('h-14 rounded-xl border grid place-items-center font-medium transition', c.length === 1 ? 'quran text-3xl' : 'text-sm', quiz.picked ? (c === q.answer ? 'bg-[var(--color-sage-100)] border-[var(--color-sage)] dark:bg-[rgba(120,153,135,.2)]' : c === quiz.picked ? 'bg-[var(--color-rose-100)] border-[var(--color-rose)] dark:bg-[rgba(180,101,91,.2)]' : 'border-[var(--color-line)] opacity-50') : 'border-[var(--color-line)] hover:bg-[var(--color-surface-2)]')}>{c}</button>)}</div>
            {quiz.picked && <div className="mt-3 flex items-center justify-between rise"><span className="text-sm flex items-center gap-1.5">{quiz.picked === q.answer ? <><CheckCircle2 size={16} className="text-[var(--color-brand)]" /> صحيح</> : <><AlertTriangle size={16} className="text-[var(--color-amber)]" /> الإجابة: {q.answer}</>}</span>{quiz.i < items.length - 1 && <button onClick={() => setQuiz({ ...quiz, i: quiz.i + 1, picked: null })} className="btn btn-ghost !py-1.5 text-xs">التالي</button>}</div>}
          </div>
        ))}
        {stage === 3 && (
          <div className="stagger text-center">
            <p className="text-sm text-[var(--color-ink-2)] text-right leading-relaxed">{lesson.apply.instruction}</p>
            <div className="mt-4"><Word item={{ w: lesson.apply.word, ref: lesson.apply.ref }} big reciter={profile.reciter} /></div>
            <div className="mt-5"><WordRecorder onDone={(b, heard) => onApplied(heard)} hint="سجّل بتؤدة ثم استمع إلى نفسك" /></div>
            {busy && <p className="text-xs text-[var(--color-ink-3)] mt-3">نحاذي ما سمعناه مع الكلمة…</p>}
            {fb && !busy && <p className={cx('text-xs mt-3', fb.status === 'ok' ? 'text-[var(--color-brand)] dark:text-[#9CCDB9]' : 'text-[var(--color-amber)]')}>{fb.summary} {fb.simulated && <Demo>محاكاة</Demo>}</p>}
          </div>
        )}
        {stage === 4 && (
          <div className="stagger">
            <div className="flex items-center justify-between"><p className="text-sm font-semibold">ملاحظات مركّزة</p><Demo>مثال توضيحي للمخارج</Demo></div>
            {fb && <Card className={cx('mb-3 flex gap-3', fb.status === 'ok' ? 'border-[var(--color-sage)]/50' : 'border-[var(--color-amber)]/50')}>{fb.status === 'ok' ? <CheckCircle2 size={18} className="text-[var(--color-brand)] shrink-0 mt-0.5" /> : <AlertTriangle size={18} className="text-[var(--color-amber)] shrink-0 mt-0.5" />}<div><p className="text-sm font-medium">{fb.simulated ? 'بلا دليل سمعي' : 'ما سمعه محرك التعرّف'}</p><p className="text-xs text-[var(--color-ink-2)] mt-0.5 leading-relaxed">{fb.summary}</p></div></Card>}
            <div className="mt-3 flex flex-col gap-2">{(attempt >= 2 ? lesson.correct.feedback.map((f) => ({ ...f, status: 'ok', text: f.status === 'warn' ? 'تحسّن ملحوظ في المحاولة الثانية.' : f.text })) : lesson.correct.feedback).map((f) => <Card key={f.k} className={cx('flex gap-3', f.status === 'ok' ? 'border-[var(--color-sage)]/50' : 'border-[var(--color-amber)]/50')}>{f.status === 'ok' ? <CheckCircle2 size={18} className="text-[var(--color-brand)] shrink-0 mt-0.5" /> : <AlertTriangle size={18} className="text-[var(--color-amber)] shrink-0 mt-0.5" />}<div><p className="text-sm font-medium">{f.k}</p><p className="text-xs text-[var(--color-ink-2)] mt-0.5 leading-relaxed">{f.text}</p></div></Card>)}</div>
            <Card className="mt-3 text-center !bg-[var(--color-surface-2)] !border-transparent"><p className="text-sm font-medium">حاول مرة أخرى بعد قراءة الملاحظات</p><div className="mt-2"><WordRecorder compact hint="المحاولة الثانية" onDone={(b, heard) => onApplied(heard)} /></div>{busy && <p className="text-xs text-[var(--color-ink-3)] mt-2">نقارن…</p>}{fb && attempt >= 2 && !busy && <p className="text-xs mt-2 text-[var(--color-brand)] dark:text-[#9CCDB9] flex items-center justify-center gap-1"><Sparkles size={13} /> {fb.summary}</p>}</Card>
          </div>
        )}
        {stage === 5 && (
          <div className="stagger">
            <p className="text-sm text-[var(--color-ink-2)] leading-relaxed">{lesson.master.note || 'طبّق المهارة في كلمات مختلفة لم تتدرب عليها.'}</p>
            <div className="mt-3 flex flex-col gap-3">{lesson.master.words.map((w) => <div key={w.w} className="card p-3"><Word item={w} reciter={profile.reciter} highlight={masterRec[w.w]} /><div className="mt-2"><WordRecorder compact hint={masterRec[w.w] ? 'وصلت ✓' : 'سجّل هذه الكلمة'} onDone={(b, heard) => onMaster(w, heard)} /></div></div>)}</div>
            {masterNote && <p className="text-xs text-[var(--color-amber)] mt-3">{masterNote}</p>}
            <p className="text-[11px] text-[var(--color-ink-3)] mt-3">سجّل كلمتين على الأقل. تُقبل الكلمة إذا تعرّف عليها محرك الكلام كما في المصحف؛ الحكم على المخرج نفسه يبقى للمعلّم.</p>
          </div>
        )}
        {stage === 6 && (
          <div className="stagger text-center pt-4">
            {!finished ? (
              <>
                <div className="mx-auto w-20 h-20 rounded-full bg-[var(--color-sage-100)] dark:bg-[rgba(120,153,135,.2)] grid place-items-center text-[var(--color-brand)] dark:text-[#9CCDB9]"><CalendarClock size={34} /></div>
                <h2 className="text-xl font-semibold mt-5">أحسنت. بقي أن نثبّت.</h2>
                <p className="text-sm text-[var(--color-ink-2)] mt-2 leading-relaxed">{lesson.retain.note || 'سنعيد التقييم لاحقاً بكلمات جديدة.'}</p>
                <Card className="mt-5 text-right"><p className="text-xs font-semibold text-[var(--color-ink-3)]">ما سيتغير في ملفك</p><ul className="text-sm mt-2 space-y-1.5"><li>• حالة المهارة: <b>قيد التثبيت</b> (لا إتقان بعد)</li><li>• الخطأ المرصود: <b>قيد التحسن</b></li><li>• موعد إعادة التقييم: <b>{relDay(daysFrom(lesson.retain.days))}</b> في كلمات لم تتدرب عليها</li></ul></Card>
                <button onClick={finish} className="btn btn-primary w-full mt-5">ثبّت وجدوِل المراجعة</button>
              </>
            ) : (
              <>
                <div className="mx-auto w-20 h-20 rounded-full bg-[var(--color-brand)] text-white grid place-items-center"><Sparkles size={34} /></div>
                <h2 className="text-xl font-semibold mt-5">تم تحديث ملفك</h2>
                <p className="text-sm text-[var(--color-ink-2)] mt-2">المهارة الآن قيد التثبيت. سنذكّرك {relDay(daysFrom(lesson.retain.days))}.</p>
                <div className="mt-6 grid grid-cols-2 gap-2"><button onClick={() => nav(`/mastery/skill/${lesson.skill}`)} className="btn btn-primary text-sm">شاهد التقدم</button><button onClick={() => nav('/home')} className="btn btn-ghost text-sm">الرئيسية</button></div>
              </>
            )}
          </div>
        )}
      </div>

      {stage < 6 && (
        <div className="px-5 pb-6 pt-2 flex gap-2">
          {stage > 0 && <button onClick={() => setStage(stage - 1)} className="btn btn-ghost !px-4"><ChevronRight size={18} /></button>}
          <button disabled={!canNext} onClick={() => setStage(stage + 1)} className="btn btn-primary flex-1">{stage === 5 ? 'إلى التثبيت' : `التالي: ${STAGE_NAMES[stage + 1].name}`} <ChevronLeft size={16} /></button>
        </div>
      )}
    </div>
  )
}
