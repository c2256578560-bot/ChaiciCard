"""python reel.py takes pop.wav output.mp4 cover.jpg"""
from PIL import Image as I,ImageDraw as D,ImageFont as F,ImageFilter as B
import numpy as np,math,sys,subprocess,random
from pathlib import Path
from functools import lru_cache as cache
root,music,out,cover=sys.argv[1:5]
W,H=1080,1920
ink='#18222D';blue='#2347FF';pink='#FA55A7';orange='#FF8021';white='#FFFFFF'
def ease(x):return 1-max(0,1-min(1,max(0,x)))**3
@cache(None)
def font(n,b):return F.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-'+('Bold' if b else 'Regular')+'.ttc',n,index=2)
@cache(280)
def label(s,n,col=ink,b=True):
 f=font(n,b);w=round(f.getlength(s));a=I.new('RGBA',(w+14,int(n*1.65)));D.Draw(a).text((w//2+7,a.height//2),s,font=f,anchor='mm',fill=col);return a
def put(a,b,x,y):a.paste(b,(round(x-b.width/2),round(y-b.height/2)),b)
def txt(a,s,y,n,c=ink,b=True,x=540):put(a,label(s,n,c,b),x,y)
def roundit(a,r):
 a=a.convert('RGBA');m=I.new('L',a.size);D.Draw(m).rounded_rectangle((0,0,a.width-1,a.height-1),r,255);a.putalpha(m);return a
def size(a,w):return a.resize((int(w),round(a.height*w/a.width)),I.Resampling.BILINEAR)
def shadow(a,r=28,op=.32):
 p=r*3;b=I.new('RGBA',(a.width+p*2,a.height+p*2),(10,15,45,0));m=I.new('L',b.size);m.paste(a.getchannel('A'),(p,p+r//2));b.putalpha(m.filter(B.GaussianBlur(r)).point(lambda x:x*op));b.alpha_composite(a,(p,p));return b
@cache(None)
def shot(name):return I.open(Path(root)/(name+'.jpg')).convert('RGB')
def bg(end):
 y,x=np.mgrid[0:480,0:270]/270
 c=np.zeros((480,270,3))+([10,27,148] if end else [250,248,241])
 for u,v,r,color in ([(.45,.43,.94,[55,106,255]),(.1,.04,.5,[38,69,240])] if end else [(0,.14,.46,[181,219,251]),(1,.76,.45,[255,205,224]),(.04,1.46,.49,[255,229,176]),(.84,1.8,.56,[206,203,245])]):
  c+=np.exp(-((x-u)**2+(y-v)**2)/r**2)[:,:,None]*(color-c)
 a=I.fromarray(c.astype('uint8')).resize((W,H));d=D.Draw(a,'RGBA')
 for i in range(0,W,47):
  for j in range(0,H,47):d.ellipse((i,j,i+3,j+3),(20,40,90,21) if not end else (255,255,255,27))
 return a
base=bg(False);finish=bg(True)
shell=roundit(I.new('RGB',(628,1360),'#111118'),91)
d=D.Draw(shell);d.rounded_rectangle((3,3,624,1356),89,outline='#515361',width=4);d.rounded_rectangle((16,16,611,1343),77,fill=white)
d.rounded_rectangle((230,30,398,75),24,fill='black');d.ellipse((362,43,381,62),fill='#1d2234')
d.text((81,51),'9:41',font=font(25,True),anchor='mm',fill=ink)
for j in range(4):d.rounded_rectangle((476+j*10,57-j*5,482+j*10,65),2,ink)
d.rounded_rectangle((525,42,565,63),5,outline=ink,width=2);d.rectangle((529,46,560,59),ink)
d.rounded_rectangle((209,1320,419,1328),5,ink)
shell=shadow(shell,37,.45)
import cv2 as cv
from math import sin,cos,pi,exp
cv.setNumThreads(1)
def clamp(x):return min(1,max(0,x))
def ramp(t,a,b):
 x=clamp((t-a)/(b-a));return x*x*x*(10+x*(-15+6*x))
def spring(t,a,b,amount=.06):
 x=clamp((t-a)/(b-a))
 return ramp(x,0,.72)+amount*sin(pi*ramp(x,.38,1))
def mix(a,b,k):return a+(b-a)*k
def fade(a,k):
 if k>=.999:return a
 a=a.copy();a.putalpha(a.getchannel('A').point(lambda x:x*clamp(k)));return a
def scaled(a,w,h=None):
 w=max(1,round(w));h=max(1,round(h or w*a.height/a.width))
 return I.fromarray(cv.resize(np.asarray(a),(w,h),interpolation=cv.INTER_LINEAR))
def layer(a,b,x,y,k=1,w=None,h=None,angle=0):
 if k<=.001:return
 if w:b=scaled(b,w,h)
 if abs(angle)>.01:b=b.rotate(angle,expand=True,resample=2)
 put(a,fade(b,k),x,y)
def blur(a,v):
 if v<.4:return a
 small=scaled(a,max(20,a.width/max(1,v*.55)))
 return scaled(I.fromarray(cv.GaussianBlur(np.array(small),(0,0),min(v,1.9))),a.width,a.height)
def panel(a,x,y,w,h,r,fill,alpha=1,outline=None):
 w,h=round(w),round(h)
 if min(w,h)<1 or alpha<.001:return
 pad=65;b=I.new('RGBA',(w+2*pad,h+2*pad));d=D.Draw(b)
 d.rounded_rectangle((pad,pad+18,pad+w,pad+h+18),r,(18,27,82,68))
 b=blur(b,21);d=D.Draw(b)
 d.rounded_rectangle((pad,pad,pad+w-1,pad+h-1),r,fill,outline,width=5)
 layer(a,b,x,y,alpha)
def cross(a,b,k):
 if k<=0:return a
 if k>=1:return b
 return I.blend(a,b,k)
learn=int((Path(root)/'learn.txt').read_text())
assert 0<=learn<5
def screen(t):
 if t<3.1:return shot('peel-%03d'%max(0,min(48,round((t-2.3)*60))))
 if t<4:return shot('fly-%03d'%min(53,round((t-3.1)*60)))
 src=shot('fly-053')
 for time,n in [(4.16,'card-00'),(4.88,'card-01'),(5.6,'card-02'),(6.32,'card-03'),(7.04,'card-04'),(7.76,'card-%02d'%learn),(12,'quiz'),(16,'joint'),(17.65,'echo'),(19.4,'sentence-01'),(21.4,'boss-00'),(22.25,'boss-01'),(23.1,'market-01'),(24.55,'study-01')]:
  if t<time-.24:break
  dest=shot(n)
  if t<time+.24:
   k=ramp(t,time-.24,time+.24)
   if time in (16,22.25):return cross(src,dest,k)
   # Slide on a single continuous track. A short directional shutter softens the moving edge.
   a=I.new('RGB',src.size,'#fbf9f4');x=round(585*k)
   a.paste(src,(-x,0));a.paste(dest,(585-x,0))
   return I.fromarray(cv.blur(np.array(a),(1+2*round(6*sin(k*pi)),1)))
  src=dest
 return src
def device(t):
 b=shell.copy();b.paste(screen(t),(b.width//2-292,b.height//2-588))
 return b
def capsule(a,t,starts):
 for i,(ts,title,desc) in enumerate(starts):
  end=10.32 if ts==7.74 else (starts[i+1][0] if i+1<len(starts) else 26)
  if not ts-.23<t<end+.22:continue
  parts=title.split('|');n=min(113,int(946/font(100,True).getlength(title.replace('|',''))*100))
  f=font(n,True);x=540-sum(f.getlength(v) for v in parts)/2
  for j,part in enumerate(parts):
   z=x
   for ch in part:
    w=f.getlength(ch);delay=(x-80)*.00016
    v=spring(t,ts-.22+delay,ts+.33+delay,.065);q=ramp(t,end-.23+delay,end+.06+delay)
    if v>0 and q<1:
     b=label(ch,n,[ink,blue,pink,orange][j]);k=clamp(v)*(1-q)
     layer(a,blur(b,(1-k)*7),x+w/2,251+95*(1-v)-77*q,k)
    x+=w
  v=ramp(t,ts+.02,ts+.4);q=ramp(t,end-.16,end+.12)
  layer(a,label(desc,43,'#414854',False),540,391+34*(1-v)-34*q,v*(1-q))
heads=[(1.03,'那就|拆|着|背！','背过的单词，又忘了？'),(2.35,'向右|一撕 →','沿着封条，打开四级词包'),(4.14,'一包 |5| 张单词卡','翻一张，猜猜下一个词'),(7.74,'抽到了！| SSR','看插画，听读音，学例句'),(13.87,'这张 |read| 怎么打？','选对词义，才能出招'),(16,'两个动词，|连招！','read + learn  ·  词性联合技'),(17.65,'读书，触发|共鸣','read + books  ·  词义也能连起来'),(19.4,'把词|拼成句子','用手里的牌，打出造句奥义'),(21.4,'挑战|镜霜龙','看准首领的下一招'),(23.1,'用金币|强化词卡','去市场，提升下一击的伤害'),(24.55,'答错了？|再拼一次','打开错词本，复习没记住的词')]
cards=[roundit(shot('card-%02d'%i).crop((21,37,564,585)),32) for i in range(5)]
wall=I.new('RGB',(2200,3250),'#f6f1ec')
for i in range(9):
 for j in range(13):put(wall,shadow(size(cards[(i+2*j)%5],237),6,.23),i*254+125,j*256+130)
wall=np.array(wall.rotate(10,resample=2))
pack=shadow(roundit(shot('peel-000').rotate(-3,resample=2).crop((125,258,531,850)),10),26,.5)
def drift(t):
 # Slow tracking, using subpixel sampling even at 60 Hz.
 m=np.array([[1.,0.,-530+49*(t-10)],[0.,1.,-270-118*(t-10)]])
 return I.fromarray(cv.warpAffine(wall,m,(W,H)))
def floatcard(a,t):
 # The enlarged word turns into the counter without resetting its center or speed.
 enter=spring(t,7.93,8.69,.047);change=spring(t,10.06,10.93,.053);leave=ramp(t,13.23,13.94)
 if not enter or leave>=1:return
 y=mix(905,1123,enter)+mix(0,-163,change)+leave*220+9*sin(3*t)
 w=mix(544,811,enter)+64*change;h=mix(548,819,enter)-163*change
 k=1-.91*leave
 panel(a,540,y,w*k,h*k,round((38+46*change)*k),white,clamp(enter)*(1-leave),('#ffd074' if t<10.31 else white))
 layer(a,cards[learn],540,y,clamp(enter)*(1-ramp(t,10.07,10.48)),w-18,h-18)
 v=ramp(t,10.37,10.88)*(1-leave)
 if v>0:
  for i,(s,n,c,dy) in enumerate([('CET-4  四级词库',47,blue,-195),(f'{round(1250*ease((t-10.51)/1.82)):,}',205,blue,-21),('个词条，等你收集',59,ink,154),('每张词卡都有自己的助记图',37,ink,244)]):
   p=label(s,n,c);layer(a,p,540,y+dy*k,v*ramp(t,10.36+i*.11,10.78+i*.11),p.width*k)
ans=int((Path(root)/'answer.txt').read_text())
focus=[(15,'quiz',(22,675+92*ans,564,758+92*ans),1350+88*ans,871),(16,'joint',(22,475,562,628),1112,924),(17.65,'echo',(22,475,562,628),1112,924),(19.4,'sentence-01',(23,135,557,245),927,937)]
def focusbar(a,t):
 if not 14.76<t<21.43:return
 enter=spring(t,14.77,15.4,.05);leave=ramp(t,20.9,21.43)
 y=focus[0][3];w=focus[0][4];h=171
 for time,n,box,ty,tw in focus[1:]:
  k=spring(t,time-.27,time+.39,.06)
  y=mix(y,ty,k);w=mix(w,tw,k);h=mix(h,(box[3]-box[1])*(tw-32)/(box[2]-box[0])+32,k)
 factor=(.61+.39*enter)*(1-.82*leave);y+=10*sin(t*3)-180*leave
 panel(a,540,y,w*factor,h*factor,42,white,clamp(enter)*(1-leave),'#25c78c' if t<15.96 else blue)
 for j,(time,n,box,ty,tw) in enumerate(focus):
  v=ramp(t,time-.13,time+.17)*(1-ramp(t,focus[j+1][0]-.24,focus[j+1][0]+.06) if j<3 else 1)
  if v>0:layer(a,roundit(shot(n).crop(box),17),540,y,v*(1-leave),(w-33)*factor,(h-33)*factor)
def closing(a,t):
 u=t-25.7
 v=spring(u,.12,.94,.073)
 if v>0:
  layer(a,pack,540,1120-602*v+15*sin(u*3),clamp(v),max(1,557*v),angle=11*(1-v)-6+3*sin(3*u))
 for j,(s,n,y) in enumerate([('拆词Card',149,1002),('拆一包，爬一层单词塔',53,1161)]):
  k=spring(u,.42+j*.14,1.03+j*.14);b=label(s,n,white)
  layer(a,b,540,y+130*(1-k),clamp(k),b.width*(.82+.18*k))
 for i,s in enumerate(['抽卡集词','答词闯关','造句奥义']):
  k=spring(u,.83+i*.09,1.47+i*.09)
  if k<=0:continue
  x=540+(i-1)*302*k;y=1325-34*k
  panel(a,x,y,275*k,91,45,'#426AF4',clamp(k))
  layer(a,label(s,40,white),x,y-2,ramp(k,.75,1))
 k=spring(u,1.39,2.12,.064)
 if k>0:
  panel(a,540,1514,128+629*k,135,67,white,clamp(3*k))
  layer(a,label('打开网页，免费开包  →',52,blue),540,1511,ramp(u,1.6,2.01))
  layer(a,label('c2256578560-bot.github.io/ChaiciCard/',38,white,False),540,1658,ramp(u,1.79,2.25))
def frame(t):
 a=base.copy()
 if t<1.3:
  k=spring(t,.03,.65,.08);z=ramp(t,.64,1.19)
  panel(a,540,930+255*z,120+524*k,128+1130*z,65,blue,1-z)
  layer(a,label('拆词Card',74,white),540,923+120*z,ramp(t,.21,.56)*(1-ramp(t,.69,.92)))
 if t<26.37 and (t<10.81 or t>13.29):
  k=spring(t,.62,1.38,.038);z=ramp(t,25.58,26.34)
  hide=ramp(t,10,10.79)*(1-ramp(t,13.29,14.08))
  p=clamp(k)*(1-z)*(1-hide)
  if p>0:
   b=device(t)
   zoom=.966+.012*sin(t*2.2)+.08*ramp(t,2,3.16)*(1-ramp(t,3.16,4.35))
   w=b.width*zoom*(1-.22*hide-.37*z);h=b.height*zoom*(.095+.905*k)*(1-.36*z-.16*hide)
   x=540+13*sin(t*1.54);y=1191+13*sin(t*2.48)-250*(1-k)-351*z
   m=cv.getRotationMatrix2D((b.width/2,b.height/2),.94*sin(t*1.88)+5*(1-k)-6*z,1)
   m[:,0]*=w/b.width;m[:,1]*=h/b.height
   m[:,2]=np.array([x,y])-m[:,:2]@np.array([b.width/2,b.height/2])
   b=I.fromarray(cv.warpAffine(np.asarray(b),m,(W,H)))
   a.paste(b,(0,0),fade(b,p))
   if 2.08<t<3.32:
    pos=ramp(t,2.18,3.17);u=ramp(t,2.08,2.32)*(1-ramp(t,3.05,3.32))
    panel(a,x-163+316*pos,y-290-67*pos,79+42*sin(pi*pos),79,40,white,u*.7)
 if t<26.25:capsule(a,t,heads)
 if 3.28<t<5.84 or 26<t<29.55:
  u=t-3.28 if t<6 else t-26
  rng=random.Random(7);d=D.Draw(a,'RGBA')
  for j in range(76):
   side=(-1)**j
   x=540+side*(rng.uniform(70,180)+rng.uniform(290,520)*(1-exp(-2*u)))+24*sin(5*u+j)
   y=(900 if t<6 else 620)-rng.uniform(300,1120)*u+510*u*u
   ang=6*u+j;dx=9*sin(ang);dy=9*cos(ang)
   d.line((x-dx,y-dy,x+dx,y+dy),rng.choice([(238,104,188),(255,184,58),(97,216,196),(110,148,255)])+(int(230*ramp(u,0,.14)*(1-ramp(u,1.6,2.55))),),max(1,round(7*abs(cos(ang*1.4)))))
 if 9.92<t<14.08:
  v=ramp(t,9.92,10.78)*(1-ramp(t,13.28,14.08));a=cross(a,drift(t),v)
 if 7.9<t<14:floatcard(a,t)
 focusbar(a,t)
 if t>25.52:
  a=cross(a,finish,ramp(t,25.52,26.29)).copy();closing(a,t)
 return a
if __name__=='__main__':
 frame(1.74).save(cover,quality=93)
 p=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r','60','-i','-','-i',music,'-c:v','libx264','-threads','6','-preset','veryfast','-crf','21','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart',out],stdin=subprocess.PIPE)
 for i in range(1800):
  p.stdin.write(frame(i/60).tobytes())
  if i%120==0:print(i,flush=True)
 p.stdin.close();sys.exit(p.wait())
