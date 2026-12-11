"""يحمّل نموذج التعرّف القرآني Abdou/quran-asr-tiny (Conformer-CTC، رخصة MIT) بمراجعة مثبتة ويتحقق من البصمة.
مع --tashkeel يحمّل نموذج فحص الحركات NAMAA-Space/Cohere-Speech-Tashkeel-3-Nano (Apache-2.0)."""
import hashlib, os, sys, urllib.request
REPO = 'Abdou/quran-asr-tiny'
REV = 'a291b33fd5a31cc4f212363ee1ba2d56d9710b49'
FILES = {
    'model.int8.onnx': '58de6db034bb4f6516b3bc1c68e7a0ac4e77abffe603a550ee87b39dcd0c7ac6',
    'tokens.txt': '75b53814499cee84a07c7b7a318524d30bcaf84273c0f8b28a04176023e8c74f',
    'LICENSE': None,
}
if '--tashkeel' in sys.argv:
    sys.argv.remove('--tashkeel')
    REPO = 'NAMAA-Space/Cohere-Speech-Tashkeel-3-Nano'
    REV = '9db3733e3000b2fee2e6971f471c455cc86888a1'
    FILES = {'model.safetensors': 'bafcd3b850539ca8432de7768bc87830dbf1eb15e1e82fc42133fbff2adfe20c', 'config.json': None, 'generation_config.json': None, 'processor_config.json': None,
             'tokenizer.json': None, 'tokenizer_config.json': None, 'chat_template.jinja': None, 'alignment_tokenizer/tokenizer.json': None, 'alignment_tokenizer/tokenizer_config.json': None, 'README.md': None}
    default = 'model-tashkeel'
else:
    default = 'model-ctc'
dest = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), default)
os.makedirs(dest, exist_ok=True)
for name, sha in FILES.items():
    path = os.path.join(dest, name)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if not os.path.exists(path):
        urllib.request.urlretrieve(f'https://huggingface.co/{REPO}/resolve/{REV}/{name}', path)
    if sha:
        h = hashlib.sha256()
        with open(path, 'rb') as f:
            for chunk in iter(lambda: f.read(1 << 20), b''):
                h.update(chunk)
        h = h.hexdigest()
        if h != sha:
            print(name, 'checksum mismatch', h); sys.exit(1)
print('model ok', dest)
