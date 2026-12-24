import os,cv2 as c,numpy as np,glob,subprocess,imageio_ffmpeg as ff,math
from PIL import Image,ImageDraw,ImageFont
from functools import lru_cache
c.setNumThreads(3)
W,H=1080,1920
def pic(p):return c.resize(c.imdecode(np.fromfile(p,np.uint8),1),(W,H),interpolation=c.INTER_LANCZOS4)
hug,ade=map(pic,sorted(glob.glob(os.environ['SC']+'/*.png'))[2:])
ui,ui2=map(pic,sorted(glob.glob('../outputs/*1203/催婚/0[56]*png')))
atlas=Image.open(glob.glob('../GitHub仓库/ade-character-animation/assets/actions*/*.png')[0]).crop((0,0,418,418)).convert('RGBA')
v=c.VideoCapture(os.environ['VID'])
F={}
for i in range(596):
 v.grab()
 if i<121 or i>=564:F[i]=v.retrieve()[1]
v.release()
y,x=np.mgrid[:640,:360].astype('f')
@lru_cache(2)
def flow(i):
 a,b=[c.cvtColor(c.resize(F[j],(360,640)),c.COLOR_BGR2GRAY) for j in [i,i+1]]
 dis=c.DISOpticalFlow_create(c.DISOPTICAL_FLOW_PRESET_MEDIUM)
 return dis.calc(a,b,None),dis.calc(b,a,None)
def frame(s):
 i=int(s);p=float(s-i)
 if p<.01:return F[i].copy()
 a,b=flow(i)
 def warp(j,d,t):
  grid=c.merge([x,y])-d*t
  return c.remap(F[j],c.resize(grid,(W,H))*3+1,None,1,borderMode=1)
 return c.addWeighted(warp(i,a,p),1-p,warp(i+1,b,1-p),p,0)
def crop(im,z,cx,cy):
 l=np.clip(cx-180/z,0,360-360/z);u=np.clip(cy-320/z,0,640-640/z)
 return c.warpAffine(im,np.float32([[z,0,-3*z*l],[0,z,-3*z*u]]),(W,H),borderMode=1)
def ease(t):
 t=np.clip(t,0,1);return t*t*(3-2*t)
def lip(im,X,Y,w,h,angle,amt,mode):
 X,Y=int(3*X),int(3*Y);r=int(6*w);a=im[Y-r:Y+r,X-r:X+r]
 yy,xx=np.mgrid[-r:r,-r:r].astype('f')
 u=(xx+angle*yy)/np.hypot(1,angle);q=(yy-angle*xx)/np.hypot(1,angle)
 if mode=='hug':
  line=q+5*(u/43)**2
  gap=amt*15*np.maximum(0,1-(u/43)**2)**1.6
  d=np.clip(line,-.24*gap,.76*gap)*np.exp(-(line/50)**2)
  inside=np.minimum(line+.24*gap,.76*gap-line)
  mask=np.clip(inside/2,0,1)[:,:,None]
  color=np.where((line<gap*.08)[:,:,None],np.array([97,128,159]),np.array([22,21,56]))
 else:
  strength=(amt-.52)*1.28 if mode=='live' else (amt-1)*3.9
  d=strength*q*np.exp(-(u/(w*3))**4-(q/(3*h))**2)
  if mode=='ade':
   ratio=.13+.87*amt
   d=-(1-ratio)*29*np.clip(q/(29*ratio),-1,1)*np.clip((73-abs(q))/(73-29*ratio),0,1)*np.exp(-(u/41)**6)
 d=(d/np.hypot(1,angle)).astype('f')
 b=c.remap(a,r+xx+angle*d,r+yy-d,1,borderMode=1)
 if mode=='hug':b=b*(1-mask)+mask*color
 a[:]=b
@lru_cache(32)
def label(s,size):
 font=ImageFont.truetype('C:/Windows/Fonts/msyhbd.ttc',size)
 im=Image.new('RGBA',(1080,150));d=ImageDraw.Draw(im)
 d.text((540,70),s,font=font,anchor='mm',fill='white',stroke_width=6,stroke_fill=(26,19,15,235))
 return np.array(im)
def paste(im,arr,l,u):
 h,w=arr.shape[:2];i=max(-l,0);j=max(-u,0);l=max(0,l);u=max(0,u)
 arr=arr[j:j+H-u,i:i+W-l];h,w=arr.shape[:2];a=arr[:,:,3:]/255
 im[u:u+h,l:l+w]=im[u:u+h,l:l+w]*(1-a)+arr[:,:,2::-1]*a
def sub(im,s,y=1430):paste(im,label(s,65),0,y)
env=np.load('voice.npy').reshape(720,-1).std(1)
env=np.convolve(np.clip((env-300)/2550,0,1),[.22,.55,.23],'same')
def loc(s,start,pts):
 return [np.interp(s,start+4*np.arange(len(pts)),a) for a in zip(*pts)]
def gesture(im,X,Y,rx,ry,theta,dy):
 l=int((X-rx)*3);u=int((Y-ry)*3)
 b=im[u:int((Y+ry)*3),l:int((X+rx)*3)]
 j,i=np.mgrid[:b.shape[0],:b.shape[1]].astype('f')
 dx=i-3*rx;dh=j-3*ry
 f=np.maximum(0,1-(dx/(3*rx))**2-(dh/(3*ry))**2)**2
 b[:]=c.remap(b,(i+f*dh*theta).astype('f'),(j-f*(dy*3+(dx+45)*theta)).astype('f'),1,borderMode=1)
def render(n):
 t=n/24;e=env[n]
 if t<2.125:
  s=1+29*t/2.125;im=frame(s)
  X,Y=loc(s,0,[(261,206),(261,207),(262,213),(260,212),(259,210),(259,210),(263,213),(264,211),(270,205)])
  lip(im,X,Y,7,6,.25,e,'live')
  im=crop(im,1+.085*t,188,284)
 elif t<4:
  p=(t-2.125)/1.875;im=crop(frame(30+9*p),1.88-.12*p,113,218)
 elif t<7:
  s=np.interp(t,[4,4.28,4.62,4.85,5.4,5.85,6.15,6.58,7],[44,45,48,51,60,72,84,101,111])
  im=frame(s)
  X,Y=loc(s,44,[(126,180),(121,182),(120,187),(122,188),(125,187),(130,186),(134,190),(140,194),(143,193),(146,190),(154,187),(159,195),(161,194),(160,196),(157,197),(155,193),(146,188),(136,194)])
  lip(im,X,Y,7,6,-.08,e,'live')
  im=crop(im,1.46-.135*(t-4),126,236)
 elif t<7.75:
  im=crop(frame(111+(t-7)*12),2.06,90,480)
 elif t<9.25:
  p=(t-7.75)/1.5;im=crop(frame(573+13*p),1.98-.20*p,178,497)
 elif t<9.875:
  im=crop(frame(587+8*(t-9.25)/.625),1.23,195,340)
 elif t<20:
  im=hug.copy()
  gesture(im,61,367,58,98,0,2*math.sin(t*2)-8*sum(math.exp(-((t-k)/.15)**2) for k in [15.8,16.48,17.13]))
  lip(im,207,282,16,6,-.29,e if t<15 or t>=17.6 else 0,'hug')
  if 15<=t<17.625:
   p=(t-15)/2.625
   im=crop(im,2.08-.22*p,95,446)
  else:
   p=ease((t-9.875)/5.125)
   z=1.015+.29*p if t<15 else 1.16-.15*ease((t-17.625)/2.375)
   im=crop(im,z,183+8*p,305-29*p+1.3*math.sin(t*3))
 elif t<22:
  im=crop(ui,1+.05*ease((t-20)/2),180,320)
  if t>21.56:c.circle(im,(794,1148),int(18+145*(t-21.56)),(87,144,38),6,c.LINE_AA)
 elif t<26:
  im=ui2.copy();im[1510:]=im[1870,30]
  p=ease((t-22)/.75)
  a=np.array(atlas.resize((380,380)))
  paste(im,a,int(-370+370*p),int(1518-abs(math.sin(13*t))*39*(1-p)+4*math.sin(t*5)))
  box=Image.fromarray(im[:,:,::-1]);d=ImageDraw.Draw(box)
  d.rounded_rectangle((354,1600,1010,1780),45,fill='#205f4d')
  d.text((682,1685),'妈，先抱抱我吧。',font=ImageFont.truetype('C:/Windows/Fonts/msyhbd.ttc',63),anchor='mm',fill='white')
  im=np.array(box)[:,:,::-1].copy()
 else:
  im=ade.copy();p=ease((t-26)/4)
  gesture(im,280,329,66,80,.31*ease(t-27)*math.sin(9*t),0)
  lip(im,198,307,13,10,-.16,e,'ade')
  im=crop(im,1+.105*p,180,256+6*math.sin((t-26)*9)*(1-p))
  sub(im,'难开口？' if t<27.42 else '来得体说，先练一句。',1580)
 for a,b,txt in [(.08,2.48,'人家孩子都会跑了，'),(2.56,3.95,'你对象呢？'),(4,6.94,'妈，你家孩子也会跑啊！'),(10,12.45,'妈，你先问问我，'),(12.45,14.97,'这一年过得好不好呗。'),(15.08,17.42,'那……过得好吗？'),(17.92,19.65,'现在好了。')]:
  if a<=t<b:sub(im,txt)
 return im
out='终版.mp4'
proc=subprocess.Popen([ff.get_ffmpeg_exe(),'-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','24','-i','-','-i','mix.wav','-c:v','libx264','-threads','4','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','faststart',out],stdin=subprocess.PIPE)
for n in range(720):
 im=render(n)
 if n%48==0:print(n,flush=True)
 proc.stdin.write(im.tobytes())
proc.stdin.close();assert proc.wait()==0

