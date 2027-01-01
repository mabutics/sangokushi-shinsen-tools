"""非公開の1212x540・2fpsの既存フレームから候補を出力。Pillow, NumPy。
python scripts/card-review.py 非公開キャッシュ親ディレクトリ > candidates.json
カード名と図柄は採用前に目視照合。出力は正本を更新しない。
"""
import sys
from pathlib import Path
from PIL import Image
import json,numpy as np
D=dict(zip("wei-skills wei-inherited shu-native shu-inherited qun-native qun-inherited wu-native wu-inherited han-low han-native wei-low wu-low shu-low qun-low han-inherited".split(),"wei w5 s5 si gn gi wn wi han hn low wu shu qun hn".split()))
T=json.load(open(Path(__file__).resolve().parents[1]/'data/tactics.json',encoding='utf8'))
rows=[]
for k,d in D.items():
 for t in T:
  c=t.get('detailCapture') or {}
  if c.get('sourceId')!='jp-'+k+'-20270101':continue
  rows.append([t['name'],d,c['second'],t.get('effectCategory')])
def frame(d,s):
 im=Image.open(Path(sys.argv[1])/d/('f%d.jpg'%(s*2)))
 if im.size!=(1212,540) or int(s*2)!=s*2: raise ValueError((d,s))
 return im.convert('L')
def features(im):
 a=np.asarray(im,dtype=float)
 return np.stack([a[273:288,334+j*20:350+j*20] for j in range(5)]),a[308:322,332:395]
def norm(a):
 a=a-a.mean()
 return a/max(np.linalg.norm(a),1)
data=[features(frame(d,s)) for n,d,s,e in rows]
idx={name:i for i,(name,*_) in enumerate(rows)}
ref=[norm(x) for x in data[idx['天下無双']][0]]
templates={'強化':'乱世の奸雄','制御':'疾風二連','計略複数':'神機莫測','デバフ':'淵然難測',
 '治療':'計定謀決','兵刃単体':'死戦不退','計略単体':'経天緯地','内政':'妙技巧匠','兵刃複数':'剛毅不屈','援護':'十勝十敗'}
cat={k:norm(data[idx[v]][1]) for k,v in templates.items()}
out=[]
for i,(icons,eff) in enumerate(data):
 seq=[]
 for x in icons:
  if x.max()<115:continue
  scores=[(norm(x)*r).sum() for r in ref]
  seq.append(int(np.argmax(scores)) if max(scores)>.72 else -1)
 score,k=max(((norm(eff)*r).sum(),k) for k,r in cat.items())
 n,d,s,e=rows[i]
 valid=seq and min(seq)>=0 and seq==sorted(set(seq))
 out.append(dict(name=n,second=s,applicableTroops=[['騎兵','盾兵','弓兵','槍兵','兵器'][j] for j in seq] if valid else None,
  effectCategory=k if score>=.78 and e in (None,k) else None))
json.dump(out,sys.stdout)

