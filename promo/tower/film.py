#!/usr/bin/env python3
"""Edit clean portrait captures of the real app. Usage: film.py takes out.mp4 cover.jpg."""
from pathlib import Path
import math, sys, subprocess
from PIL import Image as I, ImageDraw as D, ImageFont as F, ImageOps
from functools import lru_cache
T=Path(sys.argv[1]); OUT=Path(sys.argv[2]); COVER=Path(sys.argv[3])
MUSIC=Path(__file__).resolve().parents[1]/'music.wav'
FPS=24
W,H=720,1280
G='#f7d386'; FOG='#c8c4dc'; LIGHT='#fff4e7'
scenes=[
 ('home','进站 · 01','拆词Card：单词塔','背的词，就是你出战的牌。',3.2),
 ('tear','抽牌 · 02','横向撕开，五词入手','抽到的卡永久收藏，立即可编进牌组。',4),
 ('card','词卡 · 03','看图、听音、记搭配','英语四级和法语、西语、日语入门包。',3.3),
 ('deck','组牌 · 04','用自己的单词出战','看敌人出招，用能量换攻击、护盾和回复。',3.7),
 ('joint','联招 · 05','词性连起来','连续答对词性相近的卡，就能触发联合技。',3.7),
 ('echo','共鸣 · 06','词义对上了','不同单词也能触发语义共鸣。',3.6),
 ('sentence','奥义 · 07','把单词拼成句子','合理的长句、复杂的结构，打出更高伤害。',5.1),
 ('route','路线 · 08','普通，还是精英？','沿路线攀塔，战后挑选奖励。',3.7),
 ('boss','压轴 · 09','看懂首领，再出牌','首领有出招预告，阶段变化会改打法。',4.1),
 ('market','补给 · 10','战利品变战斗力','用金币强化词卡、购买便携道具。',4),
 ('shiny','炫包 · 11','星潮炫卡包','保底高阶；两种付费包合计每日限买 50。',4),
 ('album','图鉴 · 12','按词性找你要的牌','看技能、找搭档，直接带去组牌。',3.5),
 ('study','复习 · 13','答错的词，回去再练','战斗错词进入错题本，拼对后移出。',3.6),
 ('awards','成就 · 14','这一路，都有记录','从第一次联招到登顶，回看远征里程碑。',3.4),
 ('end','拆词Card','开一包，爬一层','打开网页就能玩，不用登录。',3),
]
@lru_cache(None)
def font(size,bold=False):
    kind='Bold' if bold else 'Regular'
    return F.truetype(f'/usr/share/fonts/opentype/noto/NotoSansCJK-{kind}.ttc',size,index=2)
def text(d,pos,s,size,c,bold=False,anchor='mm'):
    while font(size,bold).getlength(s)>W-70:size-=1
    d.text(pos,s,fill=c,font=font(size,bold),anchor=anchor)
@lru_cache(None)
def back(idx):
    a=I.new('RGB',(W,H))
    pix=a.load()
    for y in range(H):
        for x in range(W):
            wave=math.exp(-((x-W*.63)/(W*.72))**2-((y-H*.44)/(H*.59))**2)
            pix[x,y]=tuple(int(lo+d*wave) for lo,d in [(12,31),(12,19),(24,41)])
    d=D.Draw(a)
    for r in (308,332,355,411,465):
        d.ellipse((360-r,650-r,360+r,650+r),outline='#363052',width=1)
    for j in range(24):
        x=(j*53+30)%W;y=(j*j*113+233*idx)%H
        d.line((x-3,y,x+3,y),fill='#706490')
        d.line((x,y-3,x,y+3),fill='#706490')
    return a
@lru_cache(None)
def source(path):return I.open(path).convert('RGB')
def image_take(im, clip, z):
    maxw,maxh=632,806
    scale=min(maxw/clip.width,maxh/clip.height)
    cw,ch=round(clip.width*scale),round(clip.height*scale)
    focus=clip.resize((cw,ch),I.Resampling.LANCZOS)
    # A subtle camera push, bounded inside the original view.
    if z>0:
        bw,bh=round(cw*(1+z)),round(ch*(1+z))
        focus=focus.resize((bw,bh),I.Resampling.BICUBIC)
        left=(bw-cw)//2;top=(bh-ch)//2
        focus=focus.crop((left,top,left+cw,top+ch))
    x=(W-cw)//2;y=230+(810-ch)//2
    d=D.Draw(im)
    d.rounded_rectangle((x-3,y-3,x+cw+3,y+ch+3),radius=19,fill='#ac8258')
    m=I.new('L',(cw,ch));D.Draw(m).rounded_rectangle((0,0,cw,ch),radius=16,fill=255)
    im.paste(focus,(x,y),m)
def frame(scene,idx,f,n,assets):
    mode,tag,title,sub,secs=scene
    im=back(idx%3).copy(); d=D.Draw(im)
    text(d,(360,68),tag,27,G,True)
    text(d,(360,151),title,58,LIGHT,True)
    d.line((112,213,608,213),fill='#8e6b50',width=2)
    for x in [101,619]:
        d.polygon([(x,207),(x+5,213),(x,219),(x-5,213)],fill=G)
    k=(0 if len(assets)<2 else min(len(assets)-1,int(f/n*len(assets))))
    image_take(im,source(assets[k]),0.015*f/n if len(assets)==1 else 0)
    d=D.Draw(im)
    d.rounded_rectangle((26,1076,694,1151),radius=18, fill='#211936',outline='#544362',width=2)
    text(d,(360,1113),sub,28,LIGHT,False)
    text(d,(360,1197),'CHAICI CARD  /  WORD TOWER',18,FOG,True)
    d.line((40,1238,W-40,1238),fill='#474062',width=3)
    d.line((40,1238,40+(W-80)*(idx+f/n)/len(scenes),1238),fill=G,width=3)
    return im
takes=[]
for sc in scenes:
    names=sorted(T.glob(sc[0]+'-*.jpg'))
    if not names:
        f=T/(sc[0]+'.jpg')
        if not f.is_file():raise ValueError(f'Missing real take: {f}')
        names=[f]
    takes.append(names)
frame(scenes[0],0,0,1,takes[0]).save(COVER,quality=90,optimize=True)
duration=sum(sc[-1] for sc in scenes)
p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-stream_loop','-1','-i',str(MUSIC),'-map','0:v','-map','1:a','-c:v','libx264','-preset','fast','-crf','24','-maxrate','660k','-bufsize','1000k','-pix_fmt','yuv420p','-c:a','aac','-b:a','80k','-af',f'afade=t=out:st={duration-1.4}:d=1.3','-shortest','-movflags','+faststart','-metadata','title=拆词Card · 单词塔实机宣传片',str(OUT)],stdin=subprocess.PIPE)
for idx,sc in enumerate(scenes):
    n=round(sc[-1]*FPS)
    for f in range(n):
        im=frame(sc,idx,f,n,takes[idx])
        p.stdin.write(im.tobytes())
p.stdin.close()
if p.wait():raise SystemExit(p.returncode)
