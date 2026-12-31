"""Private review only. Run from repo root with Python, Pillow, NumPy and FFmpeg."""
from pathlib import Path
import subprocess, sys, json
import numpy as np
from PIL import Image

def frames(path):
    # 2424x1080 landscape dictionary. Exclude portrait and top notification bar.
    cmd = ['ffmpeg','-loglevel','error','-i',path,'-vf',
           'fps=8,scale=2424:1080,crop=680:522:1220:138,format=gray',
           '-f','rawvideo','-']
    with subprocess.Popen(cmd,stdout=subprocess.PIPE) as proc:
        while raw := proc.stdout.read(680*522):
            yield np.frombuffer(raw,dtype=np.uint8).reshape(522,680)
        if proc.wait(): raise RuntimeError('FFmpeg failed')

def extract(path, reference_second):
    out=Path('.cache/private-frames')
    out.mkdir(parents=True,exist_ok=False)
    def label(frame): return frame[167:207,20:120].astype(float).ravel()
    ref=label(next(a for i,a in enumerate(frames(path)) if i>=int(reference_second*8)))
    group=[]
    results=[]
    def flush():
        if not group:return
        i,a=group[len(group)//2]
        Image.fromarray(a).save(out/f'{i}.png')
        results.append(dict(frame=i,second=(i+.5)/8))
        group.clear()
    for i,a in enumerate(frames(path)):
        v=label(a)
        if v.std()>0 and np.corrcoef(ref,v)[0,1]>.74:group.append((i,a))
        else:flush()
    flush()
    (out/'positions.json').write_text(json.dumps(results))
    print(len(results))

if __name__=='__main__': extract(sys.argv[1],float(sys.argv[2]))
