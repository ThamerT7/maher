// محرك التقييم — طبقتان:
//  1) دليل حقيقي: محاذاة ما سمعه محرك التعرّف على الكلام مع نص المصحف (src/lib/align.js).
//     يكشف: هل قُرئت السورة أصلاً؟ أي كلمة غابت أو لم تصل واضحة؟ هل سُمع حرف ملتبس (ض/د…)؟ وتيرة القراءة.
//  2) أمثلة توضيحية مُعلَّمة (demo): تمثّل شكل تحليل المخارج/التجويد الذي يقدّمه محرك معتمد لاحقاً.
//     لا تُعرض ولا تُحتسب إلا إذا ثبت أولاً أن التلاوة قُرئت فعلاً، وتبقى موسومة «محاكاة» في كل موضع.
// لا يُجرى هنا أي تحليل فونيمي للمخارج أو التجويد؛ ما يُقدَّم على أنه حقيقي هو محاذاة الكلمات فقط.
import { paceOf } from '../lib/align.js'
import { letter as L } from '../data/letters.js'
import { ar } from '../lib/format.js'

export const CATEGORIES = {
  accuracy: 'سلامة الكلمات والحركات',
  makharij: 'مخارج الحروف',
  sifat: 'صفات الحروف',
  tajweed: 'أحكام التجويد',
  timing: 'المدود والغنة',
  waqf: 'الوقف والابتداء',
  fluency: 'الطلاقة',
}

export const FATIHA_FINDINGS = [
  {
    id: 'f-dad-1', demo: true, surah: 1, ayah: 7, i: 5, word: 'ٱلْمَغْضُوبِ', letter: 'ض', category: 'makharij', severity: 'major', confidence: 0.86,
    title: 'احتمال انحراف في مخرج الضاد', skill: 'mk-dad', lesson: 'mk-dad',
    where: 'الكلمة السادسة من الآية السابعة: «ٱلْمَغْضُوبِ»، عند الضاد الساكنة بعد الغين.',
    what: 'يبدو أن الضاد خرجت من طرف اللسان مع أصول الثنايا (قريبة من دال مفخمة) بدل خروجها من حافة اللسان مع الأضراس العليا، وبلا استطالة.',
    why: 'الضاد حرف مميز للعربية، والخلط بينه وبين الدال أو الظاء يُغيّر الحرف، وهو من الأخطاء الجلية التي تُقدَّم في التصحيح.',
    how: 'ارفع أقصى اللسان وأطبقه على الحنك، والصق حافة اللسان اليسرى بالأضراس العليا، ودع الصوت يمتد على الحافة دون أن يلمس طرف اللسان الأسنان.',
    practice: 'تدريب «ٱلْمَغْضُوبِ» ببطء، ثم «ٱلضَّآلِّينَ»، ثم كلمات جديدة فيها ضاد.',
    improved: null,
  },
  {
    id: 'f-dad-2', demo: true, surah: 1, ayah: 7, i: 8, word: 'ٱلضَّآلِّينَ', letter: 'ض', category: 'makharij', severity: 'major', confidence: 0.79,
    title: 'الضاد المشددة — النمط نفسه', skill: 'mk-dad', lesson: 'mk-dad',
    where: 'الكلمة التاسعة من الآية السابعة: «ٱلضَّآلِّينَ»، الضاد المشددة.',
    what: 'النمط نفسه المرصود في «ٱلْمَغْضُوبِ»: قِصر في زمن الرخاوة وغياب الاستطالة.',
    why: 'تكرار النمط في موضعين يرفع احتمال أنه حاجة تعلمية في المخرج، لا زلة عابرة.',
    how: 'الدرس نفسه: مخرج الضاد، مع تدريب مقارنة ض / ظ.',
    practice: 'بعد درس المخرج، سجّل الكلمتين في سياق الآية كاملة.',
    improved: null,
  },
  {
    id: 'f-madd-1', demo: true, surah: 1, ayah: 7, i: 8, word: 'ٱلضَّآلِّينَ', category: 'timing', severity: 'minor', confidence: 0.58,
    title: 'المد اللازم ربما قُصر عن ست حركات', skill: 'tj-madd-far', lesson: 'tj-madd',
    where: 'الألف الممدودة في «ٱلضَّآلِّينَ».',
    what: 'قُدِّر زمن المد بما يقارب أربع حركات نسبةً إلى سرعة قراءتك؛ المد اللازم ست حركات.',
    why: 'المد اللازم ثابت المقدار ولا يتغير بالوصل أو الوقف.',
    how: 'عدّ ست حركات بوتيرة قراءتك، لا بالثواني.',
    practice: 'تدريب الأزمنة في درس المدود.',
    improved: null,
    uncertain: true,
  },
  {
    id: 'f-ra-1', demo: true, surah: 1, ayah: 7, i: 4, word: 'غَيْرِ', letter: 'ر', category: 'tajweed', severity: 'minor', confidence: 0.46,
    title: 'ترقيق الراء في «غَيْرِ» — غير مؤكد', skill: 'tj-ra-lam', lesson: null,
    where: 'الراء المكسورة في «غَيْرِ».',
    what: 'لم يتأكد النظام من ترقيق الراء المكسورة بعد الغين المفخمة.',
    why: 'الراء المكسورة ترقق ولو سبقها حرف مفخم.',
    how: 'ارخِ اللسان عند الراء المكسورة.',
    practice: 'قارن «رَبِّ» (مفخمة) و«غَيْرِ» (مرققة).',
    improved: null,
    uncertain: true,
  },
]

export const FATIHA_STRENGTHS = [
  { k: 'الغنة', text: 'غنة النون والميم المشددتين (ٱلرَّحْمَٰنِ، إِيَّاكَ) بمقدار مناسب.', demo: true },
  { k: 'الوقف', text: 'الوقف على رؤوس الآي بالسكون المحض.', demo: true },
]

/** مهارة الحرف في مسار المخارج (للربط بين التباس حرف مسموع ودرسه) */
const letterSkill = (ch) => ({ 'ض': 'mk-dad', 'ق': 'mk-lisan-aqsa', 'ك': 'mk-lisan-aqsa', 'ج': 'mk-lisan-wasat', 'ش': 'mk-lisan-wasat', 'ي': 'mk-lisan-wasat', 'ء': 'mk-halq', 'ه': 'mk-halq', 'ع': 'mk-halq', 'ح': 'mk-halq', 'غ': 'mk-halq', 'خ': 'mk-halq', 'ل': 'mk-lam-nun-ra', 'ن': 'mk-lam-nun-ra', 'ر': 'mk-lam-nun-ra', 'ط': 'mk-nat', 'د': 'mk-nat', 'ت': 'mk-nat', 'ص': 'mk-safir', 'س': 'mk-safir', 'ز': 'mk-safir', 'ظ': 'mk-lathawi', 'ذ': 'mk-lathawi', 'ث': 'mk-lathawi', 'ف': 'mk-shafatan', 'ب': 'mk-shafatan', 'م': 'mk-shafatan', 'و': 'mk-shafatan', 'ا': 'mk-jawf' }[ch] || null)

/** يحوّل ملخص المحاذاة (من useLiveRecitation.summary) إلى حكم بالقبول أو الرفض */
export function judge(rec) {
  if (rec && rec.declined) return { verified: false, reason: 'declined' }
  if (!rec || !rec.supported) return { verified: false, reason: rec?.error ? 'error' : 'unsupported' }
  if (!rec.heard) return { verified: false, reason: 'silent' }
  if (rec.coverage < 0.5) return { verified: false, reason: rec.extra > rec.matched + rec.near ? 'offscript' : 'partial' }
  return { verified: true, reason: null }
}

export const REASONS = {
  declined: { title: 'التتبع المباشر متوقف', text: 'أوقفت التعرّف الصوتي من الإعدادات، فلا نملك دليلاً على ما قُرئ ولن نحكم عليه. فعّله لتقييم حقيقي، أو اطلب مراجعة معلّم.' },
  unsupported: { title: 'لم نستطع التحقق من تلاوتك', text: 'متصفحك لا يوفّر التعرّف على الكلام، فلا نملك دليلاً على ما قُرئ. جرّب Safari أو Chrome، أو تابع العرض التوضيحي بوضوح أنه ليس تقييماً لصوتك.' },
  error: { title: 'توقف التعرّف على الكلام', text: 'تعذّر على محرك التعرّف الاستماع إليك حتى النهاية، فلن نحكم على تلاوة لم نسمعها. أعد المحاولة.' },
  silent: { title: 'لم نسمع تلاوة', text: 'لم يصل إلى محرك التعرّف أي كلام مفهوم. تأكد من الميكروفون واقرأ بصوت واضح.' },
  offscript: { title: 'ما سمعناه ليس هذه السورة', text: 'الكلام المسموع لا يطابق آيات السورة، فلا يمكن أن نقول «أحسنت» على تلاوة لم تحدث. اقرأ السورة من أولها.' },
  partial: { title: 'سمعنا جزءاً من السورة فقط', text: 'تعرّفنا على أقل من نصف الكلمات. أكمل السورة حتى آخرها ليكون التقييم عادلاً.' },
}

/** ملاحظات حقيقية مشتقة من المحاذاة فقط — كل عنصر موسوم source:'asr' */
function recognitionFindings(rec, surah) {
  const out = []
  for (const w of rec.missed) {
    const conf = w.neighborsOk ? 0.75 : 0.6
    out.push({
      id: `r-miss-${w.ayah}-${w.i}`, source: 'asr', surah, ayah: w.ayah, i: w.i, word: w.word, letter: null, category: 'accuracy', severity: conf >= 0.7 ? 'major' : 'minor', confidence: conf, uncertain: conf < 0.7,
      title: `لم نتعرّف على «${w.word}»`, skill: 'phrases', lesson: null,
      where: `آية ${ar(w.ayah)}، الكلمة ${ar(w.i + 1)}: «${w.word}».`,
      what: w.neighborsOk ? 'الكلمتان قبلها وبعدها وصلتا واضحتين، وهذه لم تصل؛ قد تكون سُقطت أو نُطقت على غير وجهها.' : 'لم يتعرّف محرك الكلام على هذه الكلمة، وقد يكون السبب نطقاً غير واضح أو ضعفاً في التسجيل أو قصوراً في المحرك نفسه.',
      why: 'سلامة الكلمات مقدَّمة على كل ما سواها؛ إسقاط كلمة أو تبديلها يغيّر المعنى.',
      how: 'استمع إلى النطق الموثّق للكلمة، ثم اقرأ الآية كاملة ببطء مع تحقيق كل حرف.',
      practice: 'كرّر الكلمة ثلاث مرات في سياق الآية، ثم أعد تلاوة السورة.',
      evidence: 'محاذاة نصية لما سمعه محرك التعرّف على الكلام في متصفحك — ليست تحليلاً لمخرج الحرف.',
    })
  }
  for (const w of rec.nearWords) {
    if (w.confusion) {
      const { e, h } = w.confusion
      const sk = letterSkill(e)
      const ln = L(e)?.name || e
      out.push({
        id: `r-conf-${w.ayah}-${w.i}`, source: 'asr', surah, ayah: w.ayah, i: w.i, word: w.word, letter: e, category: 'makharij', severity: 'minor', confidence: 0.62, uncertain: true,
        title: `ربما سُمع ${ln} «${h}» في «${w.word}»`, skill: sk, lesson: sk === 'mk-dad' ? 'mk-dad' : null,
        where: `آية ${ar(w.ayah)}، الكلمة ${ar(w.i + 1)}: «${w.word}».`,
        what: `سمع محرك الكلام هذه الكلمة على صورة «${w.heardAs}»؛ أي أن حرف ${ln} ربما خرج قريباً من «${h}».`,
        why: 'التباس حرف بحرف يُبدّل الكلمة، وهو من أشهر الأخطاء الجلية التي يُبدأ بتصحيحها.',
        how: sk ? `راجع درس مخرج ${ln} وقارنه بالحرف المقارب، ثم أعد قراءة الكلمة.` : 'راجع مخرج الحرف وقارنه بالحرف المقارب.',
        practice: `اقرأ «${w.word}» ببطء مع تحقيق ${ln}، ثم في الآية كاملة.`,
        evidence: 'دليل نصي من محرك التعرّف على الكلام (الكلمة كُتبت بحرف آخر) — دليل أولي يستحق التأكد، لا حكم على المخرج.',
      })
    } else {
      out.push({
        id: `r-near-${w.ayah}-${w.i}`, source: 'asr', surah, ayah: w.ayah, i: w.i, word: w.word, letter: null, category: 'accuracy', severity: 'minor', confidence: 0.5, uncertain: true,
        title: `«${w.word}» لم تصل واضحة تماماً`, skill: 'phrases', lesson: null,
        where: `آية ${ar(w.ayah)}، الكلمة ${ar(w.i + 1)}: «${w.word}».`,
        what: `سُمعت على صورة قريبة: «${w.heardAs}».`,
        why: 'الوضوح في النطق يجعل كل حرف يصل بصفته.',
        how: 'اقرأها ببطء وبيّن حروفها.',
        practice: 'استمع للنطق الموثّق ثم كرّر.',
        evidence: 'محاذاة نصية تقريبية — ليست تحليلاً فونيمياً.',
      })
    }
  }
  return out
}

/**
 * التقييم.
 * @param {{surah:number, mode:string, improvedSkills:string[], recognition:object|null, demo:boolean}} p
 * recognition = ملخص useLiveRecitation.summary()؛ null إن لم يُستخدم التعرّف.
 */
export function assessRecitation({ surah = 1, mode = 'free', improvedSkills = [], recognition = null, demo = true, demoOnly = false } = {}) {
  return new Promise((resolve) => {
    setTimeout(() => {
      if (demoOnly) {
        // عرض توضيحي صريح: لا دليل سمعي، كل شيء موسوم محاكاة
        const findings = surah === 1 ? FATIHA_FINDINGS.map((f) => ({ ...f, improved: improvedSkills.includes(f.skill) ? true : null })) : []
        resolve({ surah, mode, recognition: null, verified: false, demoOnly: true, demo: true, simulated: true, reason: null, coverage: findings.length ? ['makharij', 'tajweed', 'timing', 'waqf'] : [], unsupported: ['accuracy', 'sifat', 'fluency'], findings, strengths: surah === 1 ? FATIHA_STRENGTHS : [], accuracy: null })
        return
      }
      const verdict = judge(recognition)
      const base = { surah, mode, recognition, verified: verdict.verified, reason: verdict.reason, simulated: false }
      if (!verdict.verified) {
        resolve({ ...base, coverage: [], unsupported: Object.keys(CATEGORIES), findings: [], strengths: [] })
        return
      }
      const rec = recognition
      const findings = recognitionFindings(rec, surah)
      const strengths = []
      const clean = rec.missed.length === 0 && rec.nearWords.length === 0
      strengths.push({ k: 'سلامة الكلمات', text: clean ? `تعرّفنا على كلمات السورة كلها (${ar(rec.total)}) كما في المصحف.` : `تعرّفنا على ${ar(rec.matched + rec.near)} من ${ar(rec.total)} كلمة.`, source: 'asr' })
      const pace = paceOf(rec.matched + rec.near, rec.durationMs)
      if (pace) strengths.push({ k: 'وتيرة القراءة', text: `نحو ${ar(pace.wpm)} كلمة في الدقيقة — تقارب مرتبة ${pace.level}.`, source: 'asr' })
      const coverage = ['accuracy', 'fluency']
      let unsupported = ['makharij', 'sifat', 'tajweed', 'timing', 'waqf']
      const demoFindings = demo && surah === 1 ? FATIHA_FINDINGS.map((f) => ({ ...f, improved: improvedSkills.includes(f.skill) ? true : null })) : []
      const demoStrengths = demo && surah === 1 ? FATIHA_STRENGTHS : []
      if (demoFindings.length) unsupported = ['sifat']
      resolve({ ...base, demo: demoFindings.length > 0, coverage: demoFindings.length ? [...coverage, 'makharij', 'tajweed', 'timing', 'waqf'] : coverage, unsupported, findings: [...findings, ...demoFindings], strengths: [...strengths, ...demoStrengths], pace, accuracy: rec.coverage })
    }, 900)
  })
}

/** تقييم كلمة واحدة أثناء الدرس — إن توفر نص مسموع نحاذيه، وإلا تبقى المحاكاة موسومة */
export function assessWord({ letter, attempt = 1, heard = null, word = null }) {
  return new Promise((resolve) => setTimeout(() => {
    if (heard != null && word) {
      import('../lib/align.js').then(({ asrNorm, sim, confusion }) => {
        const toks = String(heard).split(/\s+/).map(asrNorm).filter(Boolean)
        const target = asrNorm(word)
        let best = 0, bestTok = null
        for (const t of toks) { const s = sim(target, t); if (s > best) { best = s; bestTok = t } }
        const c = bestTok ? confusion(target, bestTok) : null
        if (!toks.length) resolve({ simulated: false, status: 'warn', confidence: 0, summary: 'لم نسمع شيئاً — حاول مرة أخرى بصوت واضح.', letter })
        else if (c) resolve({ simulated: false, status: 'warn', confidence: 0.6, summary: `سُمعت الكلمة على صورة «${bestTok}» — ${L(c.e)?.name || c.e} خرج قريباً من «${c.h}». أعد المحاولة مع تحقيق المخرج.`, letter })
        else if (best >= 0.8) resolve({ simulated: false, status: 'ok', confidence: Math.round(best * 100) / 100, summary: `وصلت الكلمة واضحة بحسب محرك التعرّف («${bestTok}»). الحكم على المخرج يبقى للمعلّم.`, letter })
        else resolve({ simulated: false, status: 'warn', confidence: Math.round(best * 100) / 100, summary: `سمعنا «${toks.join(' ')}» وهي بعيدة عن الكلمة المطلوبة. حاول مرة أخرى ببطء.`, letter })
      })
      return
    }
    const ok = attempt >= 2
    resolve({ simulated: true, confidence: ok ? 0.74 : 0.62, status: ok ? 'ok' : 'warn', summary: ok ? `الضاد الآن أقرب إلى حافة اللسان — تحسّن واضح.` : `ما زال الصوت ينحبس عند الأسنان؛ حاول مرة أخرى بإطالة الاستطالة.`, letter })
  }, 900))
}
