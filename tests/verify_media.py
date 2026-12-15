"""Vérifie les médias produits par tests/stress.js sur le poste de compilation."""
import json, math, sys, subprocess as sp
from array import array
from pathlib import Path
from PIL import Image

directory = Path(sys.argv[1])
tag = json.loads(Path('.build/stress.json').read_text(encoding='utf-8-sig'))['tag']
def file(name):
    return directory/f'stress-{tag}-{name}'

def probe(name):
    return json.loads(sp.check_output([directory/'tools/ffprobe.exe','-v','error','-show_streams','-of','json',file(name)]))['streams']

def rms(t):
    samples=array('h',sp.check_output([directory/'tools/ffmpeg.exe','-v','error','-ss',str(t),'-i',file('volume.mp4'),'-t','0.5','-ac','1','-f','s16le','-']))
    return round(math.sqrt(sum(x*x for x in samples)/len(samples)),2)

for name in ['format.webp','animation.webp','format.gif','gif.gif','format.apng','still.webp']:
    with Image.open(file(name)) as im:
        print(name, im.n_frames)
        assert im.n_frames==1 if name.startswith('still') else im.n_frames>1
        im.seek(im.n_frames-1)
        im.load()
crop=probe('crop.mp4')
assert len(crop)==1 and abs(crop[0]['width']/crop[0]['height']-9/16)<.005
assert abs(float(probe('overlap.mp4')[0]['duration'])-.7)<.05
for name in ['centre.mp3','sides.flac','centre-full.mp3']:
    stream=probe(name)[0]
    assert stream['channels']==1 and float(stream['duration'])>=.95
for name in ['voice.txt','subtitles.srt']:
    text=file(name).read_text(encoding='utf-8').strip()
    assert text and (name.endswith('.txt') or '-->' in text)
levels=[rms(t) for t in (.25,1.25,2.25)]
print('RMS',levels,'compression',file('compress.mp4').stat().st_size)
assert levels[0]>10 and levels[1]<3 and levels[2]>10
assert 0 < file('compress.mp4').stat().st_size <= 1000000
assert not file('cancel.mp4').exists()
print('OK')
