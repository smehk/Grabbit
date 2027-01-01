from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED
import sys

root = Path(__file__).resolve().parents[1]
stage = root/'dist'/'Grabbit'
legacy = '--legacy' in sys.argv
kind = 'windows' if legacy else 'core'
target = root/'dist'/f'Grabbit-0.7.0-{kind}-x64.zip'
def digest(path):
    with path.open('rb') as f:
        h = sha256()
        for data in iter(lambda: f.read(2**20), b''):
            h.update(data)
        return h.hexdigest()

files = ['Grabbit.exe','LIRE-MOI.txt','LICENSE','tools/FFmpeg-build.txt','tools/NOTICE.txt','tools/GPL-3.0.txt','tools/moteurs.sha256','tools/Rust-LICENSES.txt']
for line in (root/'docs/moteurs.sha256').read_text().splitlines():
    h, name = line.split()
    # Downloaded from the official Gyan release by the app, never redistributed.
    if name == "ffmpeg.exe" or name == "ffprobe.exe":
        continue
    if not legacy and name == "ggml-base.bin":
        continue
    path = name if name.endswith('.dll') else 'tools/'+name
    if digest(stage/path).upper() != h:
        sys.exit('Empreinte inattendue pour '+name)
    files.append(path)
with ZipFile(target,'w',compression=ZIP_DEFLATED,compresslevel=3) as z:
    for name in files:
        z.write(stage/name,'Grabbit/'+name,compress_type=ZIP_STORED if name.endswith('.bin') else ZIP_DEFLATED)
with ZipFile(target) as z:
    if z.testzip() is not None:
        sys.exit('Archive invalide')
target.with_suffix('.zip.sha256').write_text(digest(target)+'  '+target.name+'\n', encoding='ascii')
print(target, target.stat().st_size)
