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
@cache(18)
def phone(name):
 a=shell.copy();a.paste(shot(name),(a.width//2-292,a.height//2-588));return a
cards=[]
for i in range(5):
 a=shot('card-%02d'%i).crop((21,37,564,585));cards.append(roundit(a,32))
pack=shadow(roundit(shot('tear-00').rotate(-3,resample=2).crop((125,258,531,850)),10),26,.5)
wall=I.new('RGB',(2020,3060),'#f5eff1')
for i in range(8):
 for j in range(12):put(wall,shadow(size(cards[(i+2*j)%5],237),6,.23),i*254+125,j*256+130)
wall=wall.rotate(10,resample=2)
def title(a,pieces,small,u,top=False):
 n=min(116,int(970/sum(font(100,True).getlength(s)/100 for s,c in pieces)))
 widths=[font(n,True).getlength(s) for s,c in pieces];x=(1080-sum(widths))/2
 for j,((s,c),w) in enumerate(zip(pieces,widths)):
  e=ease((u-.035*j)/.32);b=label(s,n,c)
  if e<1:b=b.filter(B.GaussianBlur(12*(1-e)));b.putalpha(b.getchannel('A').point(lambda v:v*e))
  put(a,b,x+w/2,(335 if top else 253)+65*(1-e));x+=w
 if u>.08:txt(a,small,(200 if top else 390)+30*(1-ease((u-.08)/.3)),43,'#424852',False)
def confetti(a,t):
 r=random.Random(3);d=D.Draw(a)
 for i in range(110):
  x=r.uniform(0,W);y=r.uniform(-1200,0)+t*r.uniform(420,850)+75*t*t
  if 0<y<H:
   k=i+6*t;dx=10*math.cos(k);dy=10*math.sin(k);d.line((x-dx,y-dy,x+dx,y+dy),r.choice([pink,orange,'#56e2bf','#ffe46f','#94cfff']),7)
@cache(24)
def zoom(name,box,w,col):
 b=size(shot(name).crop(box),w-14);a=I.new('RGB',(w,b.height+14),col);put(a,roundit(b,27),w/2,a.height/2);return shadow(roundit(a,32),25,.4)
def pop(a,name,box,w,y,u,col=blue):
 if u<=0:return
 b=zoom(name,box,w,col);k=ease(u/.28)+.045*math.sin(min(1,u/.42)*math.pi)
 if k<.05:return
 put(a,size(b,max(4,b.width*k)) if k!=1 else b,540,y)
sc=[
 (0,'tear-00','那就|拆|着|背！','背过的单词，又忘了？'),
 (2.5,'tear-00','向右|一撕 →','手指划过封条，打开四级词包'),
 (4,'card-00','一包 |5| 张单词卡','翻一张，猜猜下一个词'),
 (7,'card-03','抽到了！| SSR','看插画，听读音，学例句'),
 (10.5,'wall','',''),
 (14,'quiz','这张 |read| 怎么打？','选对词义，才能出招'),
 (16,'joint','两个动词，|连招！','read + learn  ·  词性联合技'),
 (17.5,'echo','读书，触发|共鸣','read + books  ·  词义也能连起来'),
 (19,'sentence-01','把词|拼成句子','用手里的牌，打出造句奥义'),
 (21,'boss-00','挑战|镜霜龙','看准首领的下一招'),
 (23,'market-00','用金币|强化词卡','逛市场，还能带走星潮炫卡包'),
 (24.5,'study-01','答错了？|再拼一次','打开错词本，复习没记住的词'),
 (26,'end','','')]
def frame(t):
 start,name,h,s=next(row for row in reversed(sc) if t>=row[0]);u=t-start
 if name=='end':
  a=finish.copy();confetti(a,u)
  b=size(pack,round(550+14*math.sin(u*3)));put(a,b.rotate(-7+4*math.cos(3*u),resample=2,expand=True),540,532+850*(1-ease(u/.46))+16*math.sin(4*u))
  txt(a,'拆词Card',1030+60*(1-ease(u/.5)),151,white)
  if u>.32:txt(a,'拆一包，爬一层单词塔',1190,55,white)
  if u>.53:
   for i,v in enumerate(['抽卡集词','答词闯关','造句奥义']):
    x=249+291*i;D.Draw(a,'RGBA').rounded_rectangle((x-134,1290,x+134,1378),45,(255,255,255,42));txt(a,v,1332,39,white,True,x)
  if u>.92:
   D.Draw(a).rounded_rectangle((173,1480,907,1612),66,white);txt(a,'打开网页，免费开包  →',1542,52,blue);txt(a,'c2256578560-bot.github.io/ChaiciCard/',1694,38,white,False)
  return a
 if name=='wall':
  x=int(520-u*45);y=int(300+u*115);a=wall.crop((x,y,x+W,y+H))
  b=a.crop((118,633,962,1287)).filter(B.GaussianBlur(27));b=I.blend(b,I.new('RGB',b.size,'white'),.86)
  put(a,shadow(roundit(b,73),29,.26),540,960)
  txt(a,'CET-4  四级词库',769,46,blue);txt(a,f'{round(1250*ease(u/1.85)):,}',940,199,blue)
  if u>1.1:txt(a,'个词条，等你收集',1123,60);txt(a,'每张词卡都有自己的助记图',1210,37,ink,False)
  return a
 a=base.copy()
 if start==2.5:name='tear-%02d'%min(10,max(0,int((u-.42)*11)))
 if start==4:name='card-%02d'%[0,1,2,4,3][min(4,int(u/.65))]
 if start==21:name='boss-%02d'%min(2,int(u/.69))
 if start==23:name=['market-00','market-01','shiny-02'][int(u/.5)]
 b=phone(name)
 if t<.64:
  k=1-ease(t/.64);b=b.rotate(-11*k,resample=2,expand=True);put(a,b,540+180*k,1210+1350*k)
 else:put(a,b,540,1210)
 title(a,[(v,[ink,blue,pink,orange][j]) for j,v in enumerate(h.split('|'))],s,u,start==0)
 if start==2.5 and .28<u<1.07:
  x=403+370*ease((u-.35)/.94);D.Draw(a,'RGBA').ellipse((x-42,870,x+42,954),(255,255,255,165),white,5)
 if start==4:confetti(a,u+.65)
 if start==7:
  r=round(700*ease(u/1.25));D.Draw(a).ellipse((540-r,1170-r,540+r,1170+r),outline='#ffd36d',width=7)
  pop(a,name,(20,37,564,582),787,1170,u-.22,'#FFB729');confetti(a,u)
 if start==14:pop(a,name,(22,677,564,767),905,1330,u-1.03,'#19bf89')
 if start in [16,17.5]:pop(a,name,(22,468,562,623) if start==16 else (22,477,562,632),944,1080,u-.28)
 if start==19:pop(a,name,(23,76,557,174),941,980,u-.42)
 if start==24.5:pop(a,name,(39,872,547,1034),877,1280,u-.27)
 return a
if __name__=='__main__':
 frame(1.5).save(cover,quality=95)
 p=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r','30','-i','-','-i',music,'-c:v','libx264','-threads','6','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart',out],stdin=subprocess.PIPE)
 for i in range(900):p.stdin.write(frame(i/30).tobytes())
 p.stdin.close();sys.exit(p.wait())
