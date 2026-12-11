"""
فحص الحركات (تقديري): هل تطابق حركاتُ ما سُمع حركاتِ المصحف؟

النموذج: NAMAA-Space/Cohere-Speech-Tashkeel-3-Nano (رخصة Apache-2.0)، طبقة تشكيل فوق Cohere Transcribe 2 Nano.
الفكرة (تحوير لطريقة Letter-Locked Tashkeel عند نماء): نقفل الحروف على نص المصحف من تنزيل، فلا يبقى للنموذج إلا اختيار
الحركات مما يسمعه، ثم نقارنها بحركات المصحف حرفاً حرفاً. فك الترميز المقيّد منقول بتصرف من tashkeel3_infer.py في مستودع نماء.

هذا فحص آلي تقديري بعد انتهاء الآية، لا حكم تجويدي؛ لا يُستخدم للمتابعة اللحظية ولا يُحفظ منه صوت.
"""
import os
import re
import threading
import time
import unicodedata

import numpy as np

DIAC = set('ًٌٍَُِّْٰ')
TASK = '<|spltoken2|>'
HARAKAT = 'ًٌٍَُِْ'  # بلا شدة
NAMES = {'َ': 'فتحة', 'ُ': 'ضمة', 'ِ': 'كسرة', 'ْ': 'سكون', 'ً': 'تنوين فتح', 'ٌ': 'تنوين ضم', 'ٍ': 'تنوين كسر'}
TANWEEN = {'ً': 'َ', 'ٌ': 'ُ', 'ٍ': 'ِ'}
QALQALA = set('قطبجد')
SMALL = set('ۣۖۗۘۙۚۛۜ۟۠ۡۢۤۥۦۧۨ۩۪ۭ۫۬ـٓۡ')
MAX_SECONDS = 32.0  # حدّ المقطع الواحد عند النموذج 35 ث

DIR = os.environ.get('TASHKEEL_DIR', os.path.join(os.path.dirname(__file__), 'model-tashkeel'))
_lock = threading.Lock()
_model = None
_error = None
_warm_ms = None


def available() -> bool:
    return os.path.isfile(os.path.join(DIR, 'model.safetensors')) and _error is None


def status():
    return {'available': available(), 'loaded': _model is not None, 'error': _error, 'warm_ms': _warm_ms}


def strip(s: str) -> str:
    return ''.join(c for c in unicodedata.normalize('NFC', s) if c not in DIAC)


def norm(t: str) -> str:
    t = unicodedata.normalize('NFC', t).replace('ٱ', 'ا')
    return re.sub(r'\s+', ' ', ''.join(c for c in t if c not in SMALL)).strip()


def letters(t: str):
    """[(حرف، حركاته مرتبة)] — الألف الخنجرية تُهمل لأنها علامة رسم"""
    out = []
    for c in t:
        if c == 'ٰ':
            continue
        if c in DIAC and out:
            out[-1][1] += c
        else:
            out.append([c, ''])
    return [(l, ''.join(sorted(d))) for l, d in out]


class _Tashkeel:
    """تحميل النموذج وفك الترميز المقيّد بهيكل حروف معلوم (منقول بتصرف من نماء، Apache-2.0)."""

    def __init__(self, repo: str, threads: int):
        import torch
        from transformers import AutoModelForSpeechSeq2Seq, AutoProcessor
        torch.set_num_threads(max(1, threads))
        self.torch = torch
        self.proc = AutoProcessor.from_pretrained(repo)
        self.model = AutoModelForSpeechSeq2Seq.from_pretrained(repo, dtype=torch.float32).eval()
        tok = self.proc.tokenizer
        self.tok = tok
        V, special = len(tok), set(tok.all_special_ids)
        self.special = special
        pieces = tok.convert_ids_to_tokens(list(range(V)))
        self.surf = [None] * V
        self.byte = {}
        for i, t in enumerate(pieces):
            if t and len(t) == 6 and t.startswith('<0x') and t.endswith('>'):
                self.byte[int(t[3:5], 16)] = i
                continue
            if i in special or t is None or (t.startswith('<') and t.endswith('>') and len(t) > 2):
                continue
            self.surf[i] = t.replace('▁', ' ')
        self.byte_id = {v: k for k, v in self.byte.items()}
        self.pure = [i for i, s in enumerate(self.surf) if s and all(c in DIAC for c in s)]
        self.first = {}
        for i, s in enumerate(self.surf):
            k = strip(s) if s else ''
            if k:
                self.first.setdefault(k[0], []).append((i, k))
        self.eos = tok.convert_tokens_to_ids('<|endoftext|>')
        self.space = [i for i, s in enumerate(self.surf) if s == ' ']
        self.task = tok.convert_tokens_to_ids(TASK)

    def _inputs(self, wav):
        inp = self.proc.apply_transcription_request([wav], language='ar')
        inp.pop('audio_chunk_index', None)
        inp = {k: v for k, v in inp.items()}
        d = inp['decoder_input_ids']
        inp['decoder_input_ids'] = self.torch.cat([d, self.torch.full_like(d[:, :1], self.task)], 1)
        return inp

    def _detok(self, ids):
        out, pend = '', b''
        for t in ids:
            if t in self.byte_id:
                pend += bytes([self.byte_id[t]])
                continue
            if pend:
                out += pend.decode('utf-8', 'ignore')
                pend = b''
            if t not in self.special:
                out += self.surf[t] or ''
        return unicodedata.normalize('NFC', out + pend.decode('utf-8', 'ignore')).strip()

    def locked(self, wav: np.ndarray, skel: str) -> str:
        inp = self._inputs(wav)
        plen, memo = inp['decoder_input_ids'].shape[1], {}
        S, B, BI = self.surf, self.byte, self.byte_id

        def fn(b, ids):
            L, c = ids.shape[0], memo.get(b)
            gen, pend, new = (c[1], c[2], [int(ids[-1])]) if c and c[0] == L - 1 else ('', b'', ids[plen:].tolist())
            for t in new:
                if t in BI:
                    pend += bytes([BI[t]])
                    try:
                        gen += pend.decode('utf-8')
                        pend = b''
                    except UnicodeDecodeError:
                        pass
                else:
                    gen += S[t] or ''
            memo[b] = (L, gen, pend)
            done = strip(gen).lstrip()
            if not skel.startswith(done):
                return [self.eos]
            rem = skel[len(done):]
            if pend:
                e = rem[:1].encode('utf-8')
                return [B[e[len(pend)]]] if rem and e.startswith(pend) and len(e) > len(pend) else [self.eos]
            if not rem:
                return [self.eos] + (self.pure if gen and not gen[-1].isspace() else [])
            cand = [i for i, k in self.first.get(rem[0], []) if rem.startswith(k)]
            if ord(rem[0]) > 127 and rem[0].encode('utf-8')[0] in B:
                cand.append(B[rem[0].encode('utf-8')[0]])
            if not done:
                cand += [i for i, k in self.first.get(' ', []) if (' ' + rem).startswith(k)] + self.space
            if gen and not gen[-1].isspace():
                cand += self.pure
            return cand or [self.eos]

        with self.torch.inference_mode():
            o = self.model.generate(**inp, max_new_tokens=2 * len(skel) + 16, prefix_allowed_tokens_fn=fn)
        return self._detok(o[0, plen:].tolist())


def load(threads: int = 4):
    """تحميل كسول عند أول فحص (النموذج ~2 غ.ب في الذاكرة)."""
    global _model, _error, _warm_ms
    if _model is not None or _error is not None:
        return _model
    with _lock:
        if _model is not None or _error is not None:
            return _model
        try:
            t = time.time()
            m = _Tashkeel(DIR, threads)
            m.locked(np.zeros(16000, dtype=np.float32), 'بسم')  # تسخين
            _warm_ms = int((time.time() - t) * 1000)
            _model = m
            print(f'[tashkeel] ready in {time.time() - t:.1f}s from {DIR}', flush=True)
        except Exception as e:  # pragma: no cover
            _error = f'{type(e).__name__}: {e}'
            print('[tashkeel] failed:', _error, flush=True)
    return _model


def compare(ref_text: str, hyp: str):
    """
    يقارن حركات ما سُمع (hyp، نفس هيكل الحروف) بحركات المصحف كلمةً كلمة.
    يتجاهل ما لا يصلح الحكم عليه: الحرف بلا حركة في المصحف، الشدة (النموذج غير مستقر فيها)، آخر حرف قبل وقف أو علامة وقف،
    التنوين المدغم في أول الكلمة التالية، صدى القلقلة على الساكن، والكلمات المقطّعة.
    """
    tokens = ref_text.split(' ')
    notes, checked = [], 0
    hyp_words = norm(hyp).split(' ')
    ref_words = [norm(t) for t in tokens]
    # محاذاة كلمات hyp مع كلمات المرجع (الهيكل واحد؛ الرموز الفارغة بعد التطبيع هي علامات الوقف)
    hi = 0
    for wi, raw in enumerate(tokens):
        rw = ref_words[wi]
        if not rw:
            continue  # علامة وقف أو رمز صغير
        hw = hyp_words[hi] if hi < len(hyp_words) else ''
        hi += 1
        if 'ٓ' in raw or 'ٓ' in raw:
            continue  # الحروف المقطّعة
        R, H = letters(rw), letters(hw)
        if [l for l, _ in R] != [l for l, _ in H]:
            continue
        nxt = tokens[wi + 1] if wi + 1 < len(tokens) else None
        pause = nxt is None or not norm(nxt)  # آخر الآية أو قبل علامة وقف
        checked += 1
        marked = [li for li, (_, dr) in enumerate(R) if any(c in HARAKAT for c in dr)]
        last_marked = marked[-1] if marked else -1  # آخر حرف يحمل حركة (ما بعده حروف مدّ: هُدًى، كُفُوًا)
        for li, ((l, dr), (_, dh)) in enumerate(zip(R, H)):
            exp = ''.join(c for c in dr if c in HARAKAT)
            heard = ''.join(c for c in dh if c in HARAKAT)
            if not exp or not heard or len(dh) > 2:
                continue
            last = li == last_marked
            if last and pause:
                continue
            if exp in TANWEEN and last and heard == TANWEEN[exp]:
                continue  # تنوين مدغم في الكلمة التالية
            if l in QALQALA and exp == 'ْ' and heard in 'َُِ':
                continue  # صدى القلقلة
            if exp == heard:
                continue
            notes.append({'w': wi, 'li': li, 'letter': l, 'exp': exp, 'heard': heard, 'text': f'حرف «{l}»: في المصحف {NAMES.get(exp, exp)} وسُمعت {NAMES.get(heard, heard)}'})
    return notes, checked


def check(audio: np.ndarray, ref_text: str, threads: int = 4):
    """يعيد {'notes': [...], 'checked': عدد الكلمات المفحوصة, 'ms': زمن الحساب} أو {'error': ...}"""
    if audio.shape[0] < 16000 * 0.4:
        return {'error': 'short'}
    if audio.shape[0] > 16000 * MAX_SECONDS:
        return {'error': 'long'}
    m = load(threads)
    if m is None:
        return {'error': _error or 'unavailable'}
    skel = strip(norm(ref_text))
    t = time.time()
    with _lock:
        hyp = m.locked(np.ascontiguousarray(audio, dtype=np.float32), skel)
    if ' '.join(strip(hyp).split()) != ' '.join(skel.split()):
        return {'error': 'mismatch', 'ms': int((time.time() - t) * 1000)}
    notes, checked = compare(ref_text, hyp)
    return {'notes': notes, 'checked': checked, 'hyp': hyp, 'ms': int((time.time() - t) * 1000)}
