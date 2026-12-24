import os,sys,json,wave,subprocess,math
from pathlib import Path
sys.path.insert(0,'lib')
import cv2 as c,numpy as np,imageio_ffmpeg
from PIL import Image,ImageDraw,ImageFont
from functools import lru_cache
c.setNumThreads(2)
W,H=720,1280
root=Path(os.environ['SRC'])
out=Path('../outputs/得体说_催婚系列_1224');out.mkdir(exist_ok=True,parents=True)
lines=json.loads(Path('lines.json').read_text('utf-8-sig'))
pics=sorted(root.rglob('*.png'))
ui=sorted(Path('../outputs').glob('*1203/催婚/0[56]*png'))
def load(f):
 return np.array(Image.open(f).convert('RGB').resize((900,1600),Image.Resampling.LANCZOS))
# mouth, scale, active time, eye coordinates
faces=[
[[(108,215,1,0,3,[(94,184)]),(235,231,1,0,0,[(247,199)])],[(217,222,1.1,3,6,[(231,193)]),(150,163,1,6,9,[(129,143),(153,132)]),(217,222,1.1,9,15,[])],[(64,267,.75,15,19,[(55,252)]),(173,134,.88,0,0,[(158,124),(177,119)])]],
[[(218,171,.8,0,4,[(223,151)]),(103,161,.82,4,6.2,[(93,145)])],[(135,176,.8,6.2,7,[(128,164)])],[(171,234,1.3,10,15,[]),(171,234,1.3,17.5,20,[])]],
[[(145,182,.9,0,3,[(155,154)]),(223,260,1,3,6,[])],[(103,196,1,6,15,[]),(214,235,1,0,0,[(216,206),(237,213)])],[(190,236,1,15,20,[])]],
[[(140,154,1,4,5.3,[(121,127),(139,122)])],[(139,253,2,8,15,[(92,187),(145,175)])],[(153,194,1.35,18,20,[(118,165),(146,152)])]],
[[(144,139,1.2,4,6,[(135,102),(165,108)])],[(162,240,1.45,6,11,[(157,199),(190,206)]),(162,240,1.45,13,16,[])],[(179,217,1.85,19,20,[])]]]
# Cuts follow reactions and gaze
shots=[
[(0,0,1.10,1.33,105,209),(3,1,1.25,1.45,220,208),(6,1,1.71,1.57,148,152),(9,1,1.34,1.13,212,224),(15,2,1.29,1.04,110,237)],
[(0,0,1.16,1.05,210,185),(4,0,1.52,1.34,89,181),(6.1,1,1.04,1.46,169,210),(8.8,2,1.29,1.04,146,243),(15,2,1.49,1.23,165,212)],
[(0,0,1.09,1.24,140,200),(3,0,1.58,1.41,221,263),(6,1,1.11,1.34,103,181),(11,1,1.18,1.04,155,242),(15,2,1.04,1.26,146,295)],
[(0,0,1.03,1.24,136,148),(5.3,1,1.05,1.17,142,198),(11,1,1.23,1.04,130,225),(15,2,1.17,1.02,115,207)],
[(0,0,1.04,1.24,139,119),(6,1,1.06,1.31,178,208),(11,1,1.48,1.14,196,249),(16,2,1.03,1.16,168,186)]]
def ease(u):
 u=max(0,min(1,u));return u*u*(3-2*u)
def crop(im,z,x,y):
 w=900/z;h=1600/z
 l=min(max(0,3*x-w*.5),900-w);top=min(max(0,3*y-h*.415),1600-h)
 return c.warpAffine(im,np.float32([[w/W,0,l],[0,h/H,top]]),(W,H),flags=c.INTER_LINEAR|c.WARP_INVERSE_MAP,borderMode=c.BORDER_REPLICATE)
@lru_cache(None)
def label(s,size,bubble):
 f=ImageFont.truetype('C:/Windows/Fonts/msyhbd.ttc',size)
 h=76 if bubble else 130
 a=Image.new('RGBA',(W,h));d=ImageDraw.Draw(a)
 if bubble:d.rounded_rectangle((32,0,W-32,h-1),34,'#17634f')
 d.multiline_text((W/2,h/2),s,font=f,anchor='mm',align='center',spacing=10,fill='white',stroke_width=0 if bubble else 4,stroke_fill='#201912')
 p=np.array(a);return p[:,:,:3],p[:,:,3:]/255.
def add(im,s,y,bubble=False):
 p,a=label(s,40 if bubble else 43,bubble);r=im[y:y+len(p)];r[:]=p*a+r*(1-a)
def wrap(s):
 if len(s)<=14:return s
 k=min([i+1 for i,v in enumerate(s) if v in '，。！？' and i<len(s)-1]+[len(s)//2+30],key=lambda n:abs(n-len(s)/2))
 if k>14 or len(s)-k>14:k=len(s)//2
 return s[:k]+'\n'+s[k:]
Y,X=np.mgrid[:533,:300].astype('f')
@lru_cache(100)
def spot(x,y,w,h):return np.exp(-((X-x)/w)**2-((Y-y)/h)**2)
def motion(im,i,j,t,p,amp):
 dx=X.copy();dy=Y.copy()
 seen=set()
 for x,y,r,a,b,eyes in faces[i][j] if j<3 else []:
  if (x,y) not in seen:
   seen.add((x,y))
   m=spot(x,y-29*r,54*r,72*r)
   dy-=m*(1.85*math.sin(t*2.7+x)+1.5*math.sin(t*1.4))
   dx-=m*(1.9*math.sin(t*1.7+y))
   for ex,ey in eyes:
    blink=max(0,1-abs((t+x*.05)%3.47-1.2)/.115)
    if blink:dy+=spot(ex,ey,8*r,5*r)*(Y-ey)*blink*1.45
  if a<=t<b:
   dy-=spot(x,y+3*r,11*r,7*r)*(amp-.26)*3.8*r
   dy-=spot(x,y+11*r,18*r,11*r)*amp*1.5*r
 if j==3:
  m=spot(150,255,103,85)
  dy-=m*(3*math.sin(4*t)+2);dx-=m*3*math.sin(2.5*t)
  x,y=[(231,221),(229,270),(213,321),(215,224),(207,213)][i]
  dx-=spot(x,y,31,51)*5*math.sin(4*t);dy-=spot(x,y,35,44)*4*math.sin(3*t)
 elif i==1 and j==1:
  dx-=spot(107,257,65,163)*(p-.5)*32;dy-=spot(107,240,78,160)*5*math.sin(p*12)
 elif i==1 and j==2:dy-=spot(43,275,29,47)*5*math.sin(t*4)
 elif i==2:dy-=spot(143,362,123,63)*7*math.sin(t*1.8)
 elif i==3 and j==2:dy-=spot(60,241,43,78)*(p-.5)*19
 elif i==4 and j==1:dx-=spot(212,271,36,35)*4*math.sin(t*4)
 elif i==0 and j==1:dy-=spot(161,365,105,62)*4*math.sin(t*2)
 elif i==0 and j==2:dy+=spot(165,176,65,110)*ease((t-17.4)/1.1)*9
 grid=c.resize(c.merge([dx*3,dy*(1600/533)]),(900,1600))
 return c.remap(im,grid,None,c.INTER_LINEAR,borderMode=c.BORDER_REPLICATE)
def render(i):
 imgs=list(map(load,pics[i*4:i*4+4]+ui))
 L=lines[i]
 v=np.frombuffer(wave.open('voice%d.wav'%i).readframes(1440000),'<i2').astype(float)
 env=np.minimum(1,np.sqrt(np.mean(v.reshape(900,-1)**2,1))/4200)
 env=np.convolve(env,[.18,.64,.18],'same')
 file=out/(pics[4*i].parent.name+'.mp4')
 proc=subprocess.Popen([imageio_ffmpeg.get_ffmpeg_exe(),'-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','720x1280','-r','30','-i','-','-i','mix%d.wav'%i,'-c:v','libx264','-threads','3','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart',str(file)],stdin=subprocess.PIPE)
 for n in range(900):
  t=n/30
  if t<20:
   seq=shots[i];k=max(k for k,s in enumerate(seq) if t>=s[0]);start,j,z1,z2,x,y=seq[k]
   p=(t-start)/((seq[k+1][0] if k+1<len(seq) else 20)-start)
   im=crop(motion(imgs[j],i,j,t,p,env[n]),z1+(z2-z1)*ease(p),x,y)
   for a,b,s in L:
    if a<=t<b:
     if i==0 and a==9:s='妈，这菜就吃一顿。' if t<11.7 else '跟我过一辈子的人，' + chr(10) + '让我慢慢挑呗？'
     add(im,wrap(s) if chr(10) not in s else s,943)
  elif t<22:
   im=crop(imgs[4],1+.04*ease((t-20)/2),150,266)
   if t>21.54:c.circle(im,(547,770),round(12+115*(t-21.54)),(42,145,116),4,c.LINE_AA)
  elif t<26:
   im=c.resize(imgs[5],(W,H));im[979:]=im[1230,10].copy()
   add(im,'阿德  ·  '+L[-1][2],1020,True)
   c.line(im,(70,1140),(70+int(580*(t-22)/4),1140),(44,130,104),5,c.LINE_AA)
  else:
   im=crop(motion(imgs[3],i,3,t,0,0),1+.065*ease((t-26)/4),150,210)
   add(im,'难开口？' if t<27.25 else '来得体说，先练一句。',979)
  if n in [37,215,365,557,641,698,840]:Image.fromarray(im).resize((180,320)).save('p%d_%d.jpg'%(i,n))
  proc.stdin.write(im.tobytes())
 proc.stdin.close();assert proc.wait()==0
 print(file,flush=True)
for arg in sys.argv[1:]:render(int(arg))

