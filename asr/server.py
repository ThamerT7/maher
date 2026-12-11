"""
خادم ماهر: يخدم واجهة dist/ ويوفّر محرك تعرّف صوتي قرآني عبر WebSocket.

المحرك: Whisper base مضبوط على تلاوة القرآن (Tarteel AI، رخصة Apache-2.0) عبر faster-whisper/CTranslate2 على المعالج.
الصوت يصل خام (PCM 16-bit, 16 kHz, أحادي) من المتصفح، يُقطَّع على السكتات، ويُعاد النص فقط. لا يُحفظ أي صوت على القرص.
"""
import asyncio
import io
import json
import os
import time
from pathlib import Path

import numpy as np
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
try:
    from asr import tashkeel
except ImportError:  # تشغيل مباشر من داخل المجلد
    import tashkeel
from fastapi.responses import FileResponse, JSONResponse, Response

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
ENGINE_KIND = os.environ.get('ASR_ENGINE', 'ctc')  # ctc (quran-asr-tiny, سريع) | whisper (tarteel whisper-base)
MODEL_DIR = os.environ.get('ASR_MODEL', str(ROOT / 'asr' / ('model-ctc' if ENGINE_KIND == 'ctc' else 'model')))
def _cpus() -> int:
    try:
        return len(os.sched_getaffinity(0))
    except Exception:
        return os.cpu_count() or 2


def _cpu_quota() -> float | None:
    try:
        q, per = open('/sys/fs/cgroup/cpu.max').read().split()
        return None if q == 'max' else int(q) / int(per)
    except Exception:
        return None


THREADS = int(os.environ.get('ASR_THREADS', '0')) or max(1, min(4, int(_cpu_quota() or _cpus())))
WORKERS = int(os.environ.get('ASR_WORKERS', '2'))
SR = 16000
FRAME = 320  # 20 ms
ENGINES = {
    'ctc': {'id': 'maher-ctc-quran', 'name': 'ماهر (قرآني سريع)', 'model': 'Abdou/quran-asr-tiny', 'license': 'MIT', 'runtime': 'sherpa-onnx Conformer-CTC int8'},
    'whisper': {'id': 'maher-whisper-quran', 'name': 'ماهر (Whisper قرآني)', 'model': 'tarteel-ai/whisper-base-ar-quran', 'license': 'Apache-2.0', 'runtime': 'faster-whisper/CTranslate2 int8'},
}
ENGINE = ENGINES[ENGINE_KIND]

# حدود التقطيع (بالثواني)
CTC = ENGINE_KIND == 'ctc'
TRAIL_SILENCE = 0.5 if CTC else 0.65   # سكتة تُغلق المقطع
SOFT_SEGMENT = 5.0 if CTC else 6.0     # بعد هذا الطول تكفي سكتة قصيرة للإغلاق (يحدّ زمن الحساب)
SOFT_SILENCE = 0.25 if CTC else 0.3
MAX_SEGMENT = 12.0 if CTC else 15.0    # أقصى طول مقطع قبل الإغلاق القسري (نموذج CTC تدرّب على مقاطع بطول آية)
DEBUG = os.environ.get('ASR_DEBUG') == '1'
PARTIAL_EVERY = 0.3 if CTC else 0.8    # أقل صوت جديد قبل نتيجة مؤقتة
PARTIAL_MIN_T = 0.25 if CTC else 0.5
LEAD_PAD = 0.4
TAIL_PAD = 0.3

app = FastAPI()
model = None
load_error = None
sem = None
warm_ms = None


def _load():
    global model, load_error, warm_ms
    if CTC:
        try:
            import sherpa_onnx
            t = time.time()
            m = sherpa_onnx.OfflineRecognizer.from_zipformer_ctc(model=os.path.join(MODEL_DIR, 'model.int8.onnx'), tokens=os.path.join(MODEL_DIR, 'tokens.txt'), num_threads=THREADS)
            st = m.create_stream(); st.accept_waveform(SR, np.zeros(SR, dtype=np.float32)); m.decode_stream(st)  # تسخين
            t1 = time.time()
            st = m.create_stream(); st.accept_waveform(SR, np.zeros(SR * 3, dtype=np.float32)); m.decode_stream(st)
            warm_ms = int((time.time() - t1) * 1000)
            model = m
            print(f'[asr] ctc model ready in {time.time() - t:.1f}s from {MODEL_DIR}', flush=True)
        except Exception as e:  # pragma: no cover
            load_error = f'{type(e).__name__}: {e}'
            print('[asr] model failed:', load_error, flush=True)
        return
    try:
        from faster_whisper import WhisperModel
        t = time.time()
        m = WhisperModel(MODEL_DIR, device='cpu', compute_type='int8', cpu_threads=THREADS, num_workers=WORKERS)
        list(m.transcribe(np.zeros(SR, dtype=np.float32), language='ar', beam_size=1, temperature=0.0)[0])  # تسخين
        t1 = time.time()
        list(m.transcribe(np.zeros(SR * 3, dtype=np.float32), language='ar', beam_size=1, temperature=0.0, word_timestamps=True)[0])
        warm_ms = int((time.time() - t1) * 1000)
        model = m
        print(f'[asr] model ready in {time.time() - t:.1f}s from {MODEL_DIR}', flush=True)
    except Exception as e:  # pragma: no cover
        load_error = f'{type(e).__name__}: {e}'
        print('[asr] model failed:', load_error, flush=True)


@app.on_event('startup')
async def _startup():
    global sem
    # تسخين نموذج فحص الحركات في الخلفية (تحميله الأول يستغرق نحو دقيقة ونصف على الخادم)
    if tashkeel.available() and os.environ.get('TASHKEEL_WARM', '1') == '1':
        import threading
        threading.Thread(target=tashkeel.load, args=(THREADS,), daemon=True).start()
    sem = asyncio.Semaphore(WORKERS)
    asyncio.get_event_loop().run_in_executor(None, _load)


def _rms(a: np.ndarray) -> float:
    return float(np.sqrt(np.mean(a * a))) if a.size else 0.0


JUNK = {'والمؤمنين', 'ما', 'يغفى', 'معلمون', 'يغفرون', 'يحضى', 'طه', 'طسم', 'الم', 'ص'}  # ما يُخرجه هذا النموذج على الصمت المحض


def _plain(w: str) -> str:
    return ''.join(ch for ch in w if 'ء' <= ch <= 'ي')


SINGLE_OK = {'ن', 'ق', 'ص'}


def transcribe_ctc(audio: np.ndarray, voiced: np.ndarray, partial: bool, rms: np.ndarray | None = None, noise: float = 0.003):
    """
    محرك CTC (quran-asr-tiny): حروف عثمانية بلا تشكيل مع زمن لكل حرف؛ نجمع الحروف كلمات ونُسقط ما لا يقع على صوت.
    لا يهلوس جُملاً على الصمت كما يفعل Whisper، لكنه قد يُخرج حرفاً أو حرفين على الضجيج.
    """
    secs = audio.shape[0] / SR
    st = model.create_stream()
    st.accept_waveform(SR, audio)
    model.decode_stream(st)
    r = st.result
    toks, ts = list(r.tokens), list(r.timestamps)
    last_voiced_s = (int(np.flatnonzero(voiced)[-1]) + 1) * FRAME / SR if voiced.any() else 0.0
    words, cur = [], None
    for t, tm in zip(toks, ts):
        if t in (' ', '▁', ''):
            cur = None
            continue
        if cur is None:
            cur = {'w': '', 's': float(tm), 'e': float(tm)}
            words.append(cur)
        cur['w'] += t
        cur['e'] = float(tm)
    out = []
    for w in words:
        s0, e0 = w['s'], w['e'] + 0.08
        f0, f1 = int(s0 * SR) // FRAME, max(int(e0 * SR) // FRAME, int(s0 * SR) // FRAME + 1)
        lo, hi = max(0, f0 - 2), min(voiced.size, f1 + 2)
        span = voiced[lo:hi]
        frac = float(span.mean()) if span.size else 0.0
        level = float(rms[lo:hi].mean()) if rms is not None and hi > lo else 0.0
        audible = level > noise * 1.5 + 0.001
        if DEBUG:
            print(f'   {"~" if partial else "="} {w["w"]} t={s0:.2f}-{e0:.2f} voiced={frac:.2f} lvl={level:.4f}', flush=True)
        if len(w['w']) == 1 and (w['w'] not in SINGLE_OK or frac < 0.5):
            continue  # حرف يتيم على ضجيج (الحروف المقطّعة المفردة: ن، ق، ص)
        if frac < 0.3 and not audible:
            continue
        out.append({'w': w['w'], 'p': 0.9, 's': round(s0, 2), 'e': round(e0, 2)})
    if partial and out and secs - last_voiced_s < 0.25:
        out.pop()  # آخر كلمة غالباً ما زالت تُنطق
    return out


def transcribe(audio: np.ndarray, voiced: np.ndarray, partial: bool, rms: np.ndarray | None = None, noise: float = 0.003):
    if CTC:
        return transcribe_ctc(audio, voiced, partial, rms, noise)
    return transcribe_whisper(audio, voiced, partial, rms, noise)


def transcribe_whisper(audio: np.ndarray, voiced: np.ndarray, partial: bool, rms: np.ndarray | None = None, noise: float = 0.003):
    """
    يعيد قائمة كلمات [{w, p, s, e}].
    voiced: علم لكل إطار 20م‌ث داخل audio. كلمة لا تقع على إطارات صوتية تُحذف (هلوسة على الصمت).
    """
    secs = audio.shape[0] / SR
    segs, _ = model.transcribe(
        audio, language='ar', task='transcribe', beam_size=1, best_of=1, temperature=0.0,
        condition_on_previous_text=False, word_timestamps=not partial, vad_filter=False,
        compression_ratio_threshold=None, log_prob_threshold=None, no_speech_threshold=None,
        max_new_tokens=int(min(440, 40 + 30 * secs)), repetition_penalty=1.05,
    )
    last_voiced_s = (int(np.flatnonzero(voiced)[-1]) + 1) * FRAME / SR if voiced.any() else 0.0
    words = []
    if partial:
        for s in segs:
            if s.avg_logprob < -1.0 or s.compression_ratio > 2.4 or s.start > last_voiced_s + 0.5:
                continue
            words.extend({'w': w, 'p': 1.0, 's': 0.0, 'e': 0.0} for w in s.text.split() if w)
        if words and secs - last_voiced_s < 0.25:
            words.pop()  # آخر كلمة غالباً مقطوعة أثناء الكلام
        while words and _plain(words[-1]['w']) in JUNK and len(words) > 1:
            words.pop()
        return words
    for s in segs:
        if s.no_speech_prob > 0.5 and s.avg_logprob < -0.45:
            continue
        if s.avg_logprob < -1.0 or s.compression_ratio > 2.4:
            continue
        for w in (s.words or []):
            txt = w.word.strip()
            if not txt or w.probability < 0.35 or w.start > last_voiced_s + 0.3:
                continue
            f0, f1 = int(w.start * SR) // FRAME, max(int(w.end * SR) // FRAME, int(w.start * SR) // FRAME + 1)
            lo, hi = max(0, f0 - 2), min(voiced.size, f1 + 2)
            span = voiced[lo:hi]
            frac = float(span.mean()) if span.size else 0.0
            level = float(rms[lo:hi].mean()) if rms is not None and hi > lo else 0.0
            audible = level > noise * 1.5 + 0.001
            junk = _plain(txt) in JUNK
            if DEBUG:
                print(f'   {"~" if partial else "="} {txt} p={w.probability:.2f} t={w.start:.2f}-{w.end:.2f} voiced={frac:.2f} lvl={level:.4f}{" junk" if junk else ""}', flush=True)
            if junk and (frac < 0.6 or w.end - w.start < 0.08):
                continue
            if frac < 0.3 and not (audible and w.probability >= 0.6):
                continue
            words.append({'w': txt, 'p': round(float(w.probability), 2), 's': round(float(w.start), 2), 'e': round(float(w.end), 2)})
    if partial and words and secs - last_voiced_s < 0.25 and words[-1]['p'] < 0.9:
        words.pop()  # آخر كلمة غالباً مقطوعة أثناء الكلام
    while words and _plain(words[-1]['w']) in JUNK and words[-1]['p'] < 0.9 and len(words) > 1:
        words.pop()  # ذيل من مفردات الهلوسة بثقة منخفضة
    return words


def decode_container(data: bytes) -> np.ndarray:
    """يفكّ ما تراكم من حاوية MediaRecorder (audio/mp4 أو audio/webm) إلى float32 16 kHz أحادي. يتسامح مع ذيل ناقص."""
    import av
    out = []
    try:
        with av.open(io.BytesIO(data), mode='r') as c:
            stream = next((x for x in c.streams if x.type == 'audio'), None)
            if stream is None:
                return np.zeros(0, dtype=np.float32)
            rs = av.AudioResampler(format='s16', layout='mono', rate=SR)
            try:
                for frame in c.decode(stream):
                    for f in rs.resample(frame):
                        out.append(f.to_ndarray().reshape(-1))
                for f in rs.resample(None):
                    out.append(f.to_ndarray().reshape(-1))
            except Exception:
                pass  # ذيل ناقص: نكتفي بما فُكّ
    except Exception:
        return np.zeros(0, dtype=np.float32)
    if not out:
        return np.zeros(0, dtype=np.float32)
    return np.concatenate(out).astype(np.float32) / 32768.0


def mp4_boxes(data: bytes):
    """يعيد قائمة (offset, size, type) للصناديق العلوية المكتملة في بايتات MP4."""
    out, off, n = [], 0, len(data)
    while off + 8 <= n:
        size = int.from_bytes(data[off:off + 4], 'big')
        typ = data[off + 4:off + 8]
        if size == 1:
            if off + 16 > n:
                break
            size = int.from_bytes(data[off + 8:off + 16], 'big')
        if size < 8 or off + size > n:
            break
        out.append((off, size, typ))
        off += size
    return out


GAP = int(TRAIL_SILENCE / 0.02)      # إطارات صمت تُغلق المقطع
SOFT_GAP = int(SOFT_SILENCE / 0.02)
LEAD_F, TAIL_F = int(LEAD_PAD / 0.02), int(TAIL_PAD / 0.02)


FULL_MAX_S = 15 * 60  # نحتفظ بآخر 15 دقيقة من الصوت في الذاكرة لفحص الحركات (لا يُكتب على القرص)
_quran = None


def ayah_by_g(g: int):
    """(رقم السورة، رقم الآية، النص) من ملفات المصحف المخدومة في dist/data/quran"""
    global _quran
    if _quran is None:
        idx = {}
        for f in sorted((DIST / 'data' / 'quran').glob('*.json')):
            try:
                d = json.loads(f.read_text(encoding='utf-8'))
                for a in d.get('ayahs', []):
                    idx[int(a['g'])] = (int(d['n']), int(a['n']), a['t'])
            except Exception:
                continue
        _quran = idx
    return _quran.get(int(g))


class Session:
    """مقطع مفتوح من الصوت + علم صوت/صمت لكل إطار 20م‌ث. يُغلق المقطع عند أول سكتة كافية حتى لو كان المحرك مشغولاً."""

    def __init__(self, ws: WebSocket):
        self.ws = ws
        self.buf = np.zeros(0, dtype=np.float32)
        self.rem = np.zeros(0, dtype=np.float32)
        self.voiced: list[bool] = []
        self.rms: list[float] = []
        self.noise = 0.004
        self.busy = False
        self.last_partial_f = 0
        self.last_partial_t = 0.0
        self.compute = 0.4
        self.seq = 0
        self.stopped = False
        self.audio_s = 0.0
        self.calls = 0
        self.fmt = 'pcm16'
        self.container = bytearray()
        self.decoded = 0
        self.peak = 0.0
        self.last_level_t = 0.0
        self.base_f = 0  # إطارات استُهلكت قبل buf[0] (لحساب الزمن المطلق للكلمات)
        self.full: list[np.ndarray] = []  # الصوت الكامل للجلسة لفحص الحركات
        self.full_n = 0
        self.full_off = 0  # عيّنات حُذفت من أول full
        self.checks = 0  # فحوص حركات معلّقة
        self.drain_t = None

    def feed_bytes(self, b: bytes):
        if self.fmt == 'pcm16':
            self.feed(np.frombuffer(b, dtype=np.int16).astype(np.float32) / 32768.0)
            return
        self.container.extend(b)
        if self.fmt == 'mp4' or (self.fmt == 'container' and bytes(self.container[4:8]) == b'ftyp'):
            self.fmt = 'mp4'
            self._feed_mp4()
            return
        if len(self.container) > 40 * 1024 * 1024:
            return
        x = decode_container(bytes(self.container))
        if x.size > self.decoded:
            self.feed(x[self.decoded:])
            self.decoded = x.size

    def _feed_mp4(self):
        """MP4 مجزّأ (Safari): نفكّ كل جزء moof+mdat مكتمل مرة واحدة، مع الجزء السابق لتجنّب عيب أول إطار AAC."""
        data = bytes(self.container)
        boxes = mp4_boxes(data)
        if not hasattr(self, 'mp4_init'):
            moof = next((i for i, b in enumerate(boxes) if b[2] == b'moof'), None)
            if moof is None:
                return
            self.mp4_init = data[:boxes[moof][0]]
            self.mp4_pos = boxes[moof][0]
            self.mp4_prev = b''
            self.mp4_prev_samples = 0
        # الأجزاء المكتملة ابتداءً من mp4_pos: كل moof يتبعه mdat
        frags = []
        i = next((k for k, b in enumerate(boxes) if b[0] == self.mp4_pos), None)
        if i is None:
            return
        while i + 1 < len(boxes) and boxes[i][2] == b'moof' and boxes[i + 1][2] == b'mdat':
            frags.append(data[boxes[i][0]:boxes[i + 1][0] + boxes[i + 1][1]])
            i += 2
        if not frags:
            return
        new = b''.join(frags)
        x = decode_container(self.mp4_init + self.mp4_prev + new)
        if x.size > self.mp4_prev_samples:
            self.feed(x[self.mp4_prev_samples:])
        last = frags[-1]
        self.mp4_prev = last
        self.mp4_prev_samples = int(decode_container(self.mp4_init + last).size)
        self.mp4_pos = boxes[i - 1][0] + boxes[i - 1][1]  # نهاية آخر mdat مُستهلك

    def feed(self, x: np.ndarray):
        if not x.size:
            return
        self.audio_s += x.size / SR
        x = np.concatenate([self.rem, x])
        n = (x.size // FRAME) * FRAME
        whole, self.rem = x[:n], x[n:]
        if not n:
            return
        frames = whole.reshape(-1, FRAME)
        rms = np.sqrt(np.mean(frames * frames, axis=1))
        for r in rms:
            r = float(r)
            # أرضية الضجيج تتبع الإطارات الهادئة فقط (لا ترتفع أثناء الكلام)
            if r < self.noise:
                self.noise = max(0.0015, r)
            elif r < self.noise * 2.5:
                self.noise = self.noise * 0.99 + r * 0.01
            self.rms.append(r)
            self.peak = max(self.peak, r)
            self.voiced.append(r > max(0.005, self.noise * 2.5 + 0.002))
        self.buf = np.concatenate([self.buf, whole])
        self.full.append(whole); self.full_n += whole.size
        while self.full_n - self.full_off > FULL_MAX_S * SR and len(self.full) > 1:
            self.full_off += self.full[0].size; self.full.pop(0)

    def slice_full(self, t0: float, t1: float) -> np.ndarray:
        a = max(self.full_off, int(t0 * SR)) - self.full_off
        b = min(self.full_n, int(t1 * SR)) - self.full_off
        if b <= a:
            return np.zeros(0, dtype=np.float32)
        cat = np.concatenate(self.full) if len(self.full) > 1 else (self.full[0] if self.full else np.zeros(0, dtype=np.float32))
        self.full = [cat]
        return cat[a:b]

    def _split(self):
        """يعيد (first, last_voiced, gap_complete, trailing_frames) أو None إن لم يكن ثمة صوت."""
        v = self.voiced
        first = next((i for i, f in enumerate(v) if f), None)
        if first is None:
            return None
        lv = first
        for i in range(first + 1, len(v)):
            if v[i]:
                if i - lv - 1 >= GAP:      # سكتة مكتملة داخل المقطع: نُغلق عندها
                    return first, lv, True, i - lv - 1
                lv = i
        return first, lv, False, len(v) - lv - 1

    def _cut(self, first: int, lv: int, upto_frames: int):
        a = max(0, first - LEAD_F)
        b = min(len(self.voiced), lv + 1 + TAIL_F)
        audio = self.buf[a * FRAME:b * FRAME]
        voiced = np.array(self.voiced[a:b], dtype=bool)
        rms = np.array(self.rms[a:b], dtype=np.float32)
        keep = min(len(self.voiced), lv + 1 + TAIL_F)
        t0 = (self.base_f + a) * FRAME / SR
        self.base_f += keep
        self.buf = self.buf[keep * FRAME:]
        self.voiced = self.voiced[keep:]
        self.rms = self.rms[keep:]
        self.last_partial_f = 0
        return audio, voiced, rms, t0

    async def send(self, obj):
        await self.ws.send_text(json.dumps(obj, ensure_ascii=False))

    async def run(self, audio, voiced, partial, rms=None, t0=0.0):
        self.busy = True
        t = time.time()
        try:
            async with sem:
                words = await asyncio.to_thread(transcribe, audio, voiced, partial, rms, self.noise)
        except Exception as e:
            await self.send({'type': 'error', 'error': f'{type(e).__name__}: {e}'})
            return
        finally:
            self.busy = False
        dt = time.time() - t
        self.compute = 0.6 * self.compute + 0.4 * dt
        self.calls += 1
        text = ' '.join(w['w'] for w in words)
        if DEBUG:
            print(f'[asr] {"partial" if partial else "FINAL"} {audio.shape[0]/SR:.1f}s in {dt*1000:.0f}ms: {text}', flush=True)
        if partial:
            await self.send({'type': 'partial', 'text': text, 'ms': int(dt * 1000)})
        else:
            self.seq += 1
            await self.send({'type': 'final', 'seq': self.seq, 'text': text, 'words': words, 't0': round(t0, 2), 'ms': int(dt * 1000), 'audio': round(audio.shape[0] / SR, 2)})

    async def check(self, g: int, t0: float, t1: float):
        """فحص حركات آية سُمعت بين t0 و t1 (ثوانٍ منذ بداية الجلسة). تقديري، يُرسل كملاحظات على الكلمات."""
        self.checks += 1
        try:
            ay = ayah_by_g(g)
            if not ay or not tashkeel.available():
                await self.send({'type': 'check', 'g': g, 'error': 'unavailable'}); return
            audio = self.slice_full(max(0.0, t0 - 0.15), t1 + 0.35)
            r = await asyncio.to_thread(tashkeel.check, audio, ay[2], THREADS)
            if DEBUG:
                print(f'[tashkeel] g={g} {t0:.1f}-{t1:.1f}s → {r.get("error") or (str(len(r["notes"])) + " notes")} in {r.get("ms")}ms', flush=True)
            r.pop('hyp', None)
            await self.send({'type': 'check', 'g': g, **r})
        except Exception as e:
            try:
                await self.send({'type': 'check', 'g': g, 'error': f'{type(e).__name__}: {e}'})
            except Exception:
                pass
        finally:
            self.checks -= 1

    async def tick(self):
        now = time.time()
        if now - self.last_level_t >= 1.0:
            self.last_level_t = now
            await self.send({'type': 'level', 'peak': round(self.peak, 4), 'noise': round(self.noise, 4), 'sec': round(self.audio_s, 1), 'fmt': self.fmt})
            self.peak = 0.0
        if self.busy or model is None:
            return
        sp = self._split()
        if sp is None:
            if len(self.voiced) > 150:  # صمت طويل: أبقِ نصف ثانية فقط
                self.base_f += len(self.voiced) - 25
                self.buf = self.buf[-25 * FRAME:]
                self.voiced = self.voiced[-25:]
                self.rms = self.rms[-25:]
            return
        first, lv, complete, gap = sp
        length_s = (lv + 1 - first) * 0.02
        close = complete or gap >= GAP or self.stopped or length_s >= MAX_SEGMENT or (length_s >= SOFT_SEGMENT and gap >= SOFT_GAP)
        if close:
            audio, voiced, rms, t0 = self._cut(first, lv, lv + 1 + TAIL_F)
            await self.run(audio, voiced, False, rms, t0)
        elif (len(self.voiced) - self.last_partial_f) * 0.02 >= PARTIAL_EVERY and now - self.last_partial_t >= max(PARTIAL_MIN_T, self.compute * 2.0):
            self.last_partial_f = len(self.voiced)
            self.last_partial_t = now
            a = max(0, first - LEAD_F)
            await self.run(self.buf[a * FRAME:], np.array(self.voiced[a:], dtype=bool), True, np.array(self.rms[a:], dtype=np.float32))

    def has_speech(self) -> bool:
        return any(self.voiced)


@app.websocket('/ws/asr')
async def ws_asr(ws: WebSocket):
    await ws.accept()
    s = Session(ws)
    await s.send({'type': 'ready', 'engine': ENGINE, 'loading': model is None and not load_error, 'error': load_error})
    if load_error:
        await ws.close()
        return

    async def pump():
        try:
            while True:
                await asyncio.sleep(0.12)
                await s.tick()
                if s.stopped and not s.has_speech() and not s.busy and s.checks == 0:
                    # مهلة قصيرة تسمح للعميل بطلب فحص حركات آخر آية بعد وصول نصّها
                    if s.drain_t is None:
                        s.drain_t = time.time()
                    if time.time() - s.drain_t < (0.7 if tashkeel.available() else 0.0):
                        continue
                    await s.send({'type': 'done', 'calls': s.calls, 'audio': round(s.audio_s, 1)})
                    try:
                        await ws.close()
                    except Exception:
                        pass
                    return
                else:
                    s.drain_t = None
        except (WebSocketDisconnect, RuntimeError):
            return

    task = asyncio.create_task(pump())
    try:
        while not task.done():
            msg = await ws.receive()
            if msg.get('type') == 'websocket.disconnect':
                break
            if msg.get('bytes') is not None:
                if not s.stopped:
                    await asyncio.to_thread(s.feed_bytes, msg['bytes']) if s.fmt != 'pcm16' else s.feed_bytes(msg['bytes'])
            elif msg.get('text'):
                try:
                    data = json.loads(msg['text'])
                except Exception:
                    data = {'type': msg['text']}
                if data.get('type') == 'stop':
                    s.stopped = True  # نواصل الاستقبال: قد تصل طلبات فحص بعد الإيقاف
                if data.get('type') == 'ping':
                    await s.send({'type': 'pong'})
                if data.get('type') == 'check':
                    try:
                        asyncio.create_task(s.check(int(data['g']), float(data['t0']), float(data['t1'])))
                    except (KeyError, TypeError, ValueError):
                        pass
                if data.get('type') == 'start':
                    s.fmt = 'pcm16' if str(data.get('format', 'pcm16')).startswith('pcm') else 'container'
    except WebSocketDisconnect:
        pass
    finally:
        task.cancel()
        try:
            await ws.close()
        except Exception:
            pass


@app.get('/healthz')
async def healthz():
    return Response('ok')


@app.get('/api/asr/health')
async def asr_health():
    return JSONResponse({'ok': model is not None, 'loading': model is None and not load_error, 'error': load_error, 'engine': ENGINE, 'kind': ENGINE_KIND, 'cpus': _cpus(), 'quota': _cpu_quota(), 'threads': THREADS, 'workers': WORKERS, 'warm_ms': warm_ms, 'load': os.getloadavg() if hasattr(os, 'getloadavg') else None, 'tashkeel': tashkeel.status()})


TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json'}


@app.get('/{path:path}')
async def static(path: str):
    file = (DIST / path).resolve()
    if not str(file).startswith(str(DIST.resolve())) or not file.is_file():
        file = DIST / 'index.html'
    ext = file.suffix
    cache = 'no-cache' if ext == '.html' else ('public, max-age=86400' if path.startswith('data/') else 'public, max-age=31536000, immutable')
    return FileResponse(str(file), media_type=TYPES.get(ext, 'application/octet-stream'), headers={'Cache-Control': cache})
