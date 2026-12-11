import React, { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, Mic } from 'lucide-react'
import { Sheet, Chip, Demo } from './ui.jsx'
import AudioButton from './AudioButton.jsx'
import { analyzeWord } from '../lib/analyze.js'
import { wordAudioUrl, splitWords } from '../lib/quran.js'
import { SIFAT_NAMES, POINTS } from '../data/letters.js'
import { lessonForSkill } from '../data/lessons.js'
import { ar, cx } from '../lib/format.js'
import { LEVEL_NAMES } from '../lib/hifz.js'
import { surahListSync } from '../lib/quran.js'
const surahName = (n) => surahListSync().find((s) => s.n === n)?.name || `سورة ${ar(n)}`

export default function WordSheet({ sel, surah, onClose, flagged, history, similar, onClear, notes }) {
  const nav = useNavigate()
  const info = useMemo(() => { if (!sel) return null; const words = splitWords(sel.ayah.t); return analyzeWord(sel.word, words[sel.i + 1]) }, [sel])
  if (!sel) return null
  const letterLessons = info.letters.filter((l) => lessonForSkill(`mk-${l.ch === 'ض' ? 'dad' : ''}`) || l.ch === 'ض')
  return (
    <Sheet open={!!sel} onClose={onClose} tall>
      <div className="text-center pt-1">
        <p className="quran text-5xl leading-[1.6]">{sel.word}</p>
        <p className="text-xs text-[var(--color-ink-3)] mt-1">{surah?.name} · آية {ar(sel.ayah.n)} · الكلمة {ar(sel.i + 1)}</p>
        {flagged && flagged !== 'haraka' && <Chip tone={flagged === 'hard' ? 'rose' : 'amber'} className="mt-2">{flagged === 'hard' ? 'رُصدت ملاحظة في هذه الكلمة' : 'ملاحظة غير مؤكدة'}</Chip>}
        {notes?.length > 0 && <Chip tone="gold" className="mt-2">ملاحظة على الحركات (تقديري)</Chip>}
      </div>
      {notes?.length > 0 && (
        <div className="mt-4 card p-3 border-[color-mix(in_oklab,var(--color-gold)_45%,transparent)]">
          <p className="text-xs font-semibold">فحص الحركات</p>
          <ul className="mt-1.5 flex flex-col gap-1">{notes.map((nt, i) => <li key={i} className="text-[12.5px] leading-relaxed">• {nt.text}</li>)}</ul>
          <p className="text-[10.5px] text-[var(--color-ink-3)] mt-2 leading-relaxed">فحص آلي يقدّر حركات ما سُمع ويقارنها بالمصحف؛ قد يخطئ مع القلقلة والمدود. أعد الكلمة وأنصت لقراءة القارئ.</p>
        </div>
      )}
      {history && (
        <div className="mt-4 card p-3">
          <div className="flex items-center justify-between"><p className="text-xs font-semibold">سجل الحفظ لهذه الكلمة</p><span className={`chip !text-[10px] lvl-${history.level}`}>{LEVEL_NAMES[history.level]}</span></div>
          <div className="mt-2 grid grid-cols-3 text-center text-xs"><div><p className="font-semibold tabular">{ar(history.total)}</p><p className="text-[10px] text-[var(--color-ink-3)]">تلاوة</p></div><div><p className="font-semibold tabular text-[var(--color-brand)]">{ar(history.ok)}</p><p className="text-[10px] text-[var(--color-ink-3)]">صحيحة</p></div><div><p className="font-semibold tabular text-[var(--color-rose)]">{ar(history.mistakes)}</p><p className="text-[10px] text-[var(--color-ink-3)]">خطأ</p></div></div>
          <p className="text-[11px] text-[var(--color-ink-3)] mt-2">مستوى الثقة {ar(history.confidence)}٪ · تحتاج {ar(history.need)} تلاوة صحيحة في جلسات منفصلة لإزالة اللون</p>
          <ul className="mt-2 flex flex-col gap-1 max-h-28 overflow-y-auto">{[...history.sessions].reverse().map((x, i) => <li key={i} className="flex items-center gap-2 text-[11px]"><span className={cx('w-2 h-2 rounded-full', x[1] ? 'bg-[var(--color-brand)]' : 'bg-[var(--color-rose)]')} /><span className="flex-1">{x[0]} · {x[1] ? 'صحيحة' : 'خطأ'}{x[2]?.startsWith?.('test') ? ' · اختبار' : ''}</span>{!x[1] && onClear && <button onClick={() => onClear(history.sessions.length - 1 - i)} className="text-[10px] underline text-[var(--color-ink-3)]">رُصد خطأً</button>}</li>)}</ul>
        </div>
      )}
      <div className="mt-4 flex items-center justify-center gap-3">
        <AudioButton size="lg" url={wordAudioUrl(surah.n, sel.ayah.n, sel.i)} label="النطق الصحيح" />
        <div className="text-right"><p className="font-medium text-sm">النطق الصحيح</p><p className="text-[11px] text-[var(--color-ink-3)]">تسجيل موثّق كلمة بكلمة</p></div>
      </div>

      <Block title="الأحكام الظاهرة في الكلمة" tag={<Demo>استخراج آلي للعرض</Demo>}>
        {info.rules.length ? info.rules.map((r) => (
          <button key={r.id} onClick={() => nav(`/academy/tajweed/${r.id}`)} className="w-full flex items-center gap-3 py-2.5 text-right">
            <span className="w-8 h-8 rounded-lg bg-[var(--color-surface-2)] grid place-items-center text-xs font-semibold">{r.beats ? ar(r.beats) : '•'}</span>
            <span className="flex-1"><span className="block text-sm font-medium">{r.name}</span><span className="block text-[11px] text-[var(--color-ink-3)] truncate">{r.what}</span></span>
            <ChevronLeft size={16} className="text-[var(--color-ink-3)]" />
          </button>
        )) : <p className="text-sm text-[var(--color-ink-3)]">لا أحكام خاصة ظاهرة — قراءة طبيعية.</p>}
      </Block>

      <Block title="مخارج الحروف وصفاتها">
        <div className="flex flex-wrap gap-2">
          {info.letters.map((l) => (
            <button key={l.ch} onClick={() => nav(`/academy/makharij/${l.ch}`)} className="card !rounded-xl px-3 py-2 flex items-center gap-2 text-right">
              <span className="quran text-2xl w-7 text-center">{l.ch}</span>
              <span><span className="block text-xs font-medium">{POINTS[l.point].name.split(' مع ')[0]}</span><span className="block text-[10px] text-[var(--color-ink-3)]">{l.sifat.slice(0, 3).map((s) => SIFAT_NAMES[s]).join(' · ')}</span></span>
            </button>
          ))}
        </div>
      </Block>

      {info.letters.some((l) => l.ch === 'ض') && (
        <Block title="دروس ذات صلة">
          <button onClick={() => nav('/lesson/mk-dad')} className="w-full card !rounded-xl p-3 flex items-center gap-3 text-right"><span className="w-9 h-9 rounded-lg bg-[var(--color-brand)] text-white grid place-items-center quran text-xl">ض</span><span className="flex-1 text-sm font-medium">مخرج الضاد — درس تفاعلي</span><ChevronLeft size={16} /></button>
        </Block>
      )}

      {similar?.length > 0 && (
        <Block title="متشابهات هذه الآية" tag={<Chip className="!text-[10px]">من نص المصحف</Chip>}>
          <div className="flex flex-col gap-2">{similar.map((p, k) => (
            <div key={k} className="card !rounded-xl p-3"><p className="quran text-lg leading-[1.9]">{p.phrase}</p><div className="mt-1.5 flex flex-wrap gap-1.5">{p.places.map(([s2, a2]) => <button key={`${s2}:${a2}`} onClick={() => { onClose(); nav(`/quran/${s2}?ayah=${a2}`) }} className="chip !text-[10px]">{surahName(s2)} {ar(a2)}</button>)}{p.count > p.places.length && <span className="text-[10px] text-[var(--color-ink-3)]">+{ar(p.count - p.places.length)}</span>}</div></div>
          ))}</div>
        </Block>
      )}

      <div className="mt-6 grid grid-cols-2 gap-2">
        <button onClick={() => nav(`/coach?surah=${surah.n}&ayah=${sel.ayah.n}&word=${sel.i}`)} className="btn btn-primary text-sm"><Mic size={16} /> تدرّب على هذه الكلمة</button>
        <button onClick={() => nav(`/coach?surah=${surah.n}&ayah=${sel.ayah.n}`)} className="btn btn-ghost text-sm">تدرّب على الآية</button>
      </div>
    </Sheet>
  )
}
const Block = ({ title, tag, children }) => (
  <div className="mt-6"><div className="flex items-center justify-between mb-2"><p className="text-xs font-semibold text-[var(--color-ink-3)]">{title}</p>{tag}</div>{children}</div>
)
