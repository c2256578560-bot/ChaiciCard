"""PV02: motion-framed edits of a recorded real ChaiciCard run, not reconstructed UI."""
from pathlib import Path
import sys,os,math,random,json,subprocess,concurrent.futures
from PIL import Image,ImageDraw,ImageFont,ImageFilter
root=Path(__file__).resolve().parents[2]
cap,out=[Path(x).resolve() for x in sys.argv[1:3]]
out.mkdir(parents=True,exist_ok=True)
take=json.loads((cap/'capture.json').read_text())
source=take['source']
reference=Path(sys.argv[3]).resolve() if len(sys.argv)>3 else None
W,H=1920,1080
char='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
book='/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc'
lat='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def font(n,face=char):return ImageFont.truetype(face,n,index=2 if face in (char,book) else 0)
# Copy is editorial, independent of accessible captions. Every affordance shown is real footage.
edits=[
  ('title',6,'01 / THE HAND','以词为刃',['把记住的词，变成手中的牌。'],'玩法宣传片 / ACTUAL GAMEPLAY','d9ba85',0),
  ('careers',7,'02 / CAREERS','三条道路',['博识加伤 · 速记回能','圣词加盾。三职业皆通七元素。'],'职业选择 / 实机','c3b0fc',1),
  ('pack',7,'03 / OPEN A PACK','从第一包开始',['撕封条，翻出五张词卡。','看图、看例句，也能听读音。'],'当前版本开包 / 实机','82d9e3',0),
  ('quiz',7,'04 / DRAW & RECALL','答对了，才出招',['手牌随机刷新。','认出词义，再决定攻或守。'],'随机手牌 / 词义选择','d6c0f8',1),
  ('react',7,'05 / REACTION','火遇见岩',['连续答对这里的 read 与 books。','元素相遇，触发「熔铸」。'],'七元素 / 反应与共鸣','efae76',0),
  ('spell',7,'06 / SENTENCE ULT','一句话，成奥义',['先答对两次，再用手里的词造句。','有效句型触发奥义。'],'造句奥义 / 实机','e9cb91',1),
  ('gear',7,'07 / SUPPLIES','要打，也要备战',['从塔里挣金币，再去市场补给。','两格随身道具，自己决定带什么。'],'市场 / 个人装备页','91d9b2',0),
  ('route',8,'08 / THE ROUTE','下一步走哪？',['五区四十层。','在战斗、休整、奇遇和商店间取舍。'],'分支地图 / Roguelike','abcaef',1),
  ('boss',8,'09 / BOSS','先读懂敌人的意图',['先看护盾、蓄力和攻击预告。','把手牌与眼前的局势连起来。'],'守关首领 / 实机','f3bf95',0),
  ('review',6,'10 / THE ECHO','词界回响',['带走你的新词，留下这一局的记忆。','文字有尽，回响无终。'],'无需账号 · 打开网页即可玩','f0d394',1),
]
def rgb(color):return tuple(int(color[i:i+2],16) for i in (0,2,4))
def spawn(args):subprocess.run(['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-y',*map(str,args)],check=True)
def design(idx,ed):
    key,d,eng,title,lines,foot,accent,side=ed
    r=random.Random(idx+117);ink=rgb(accent)
    l=40 if side else 660
    text_x=1348 if side else 110
    # Underlay is generated original unbranded geometry. Low frequency gradients
    # preserve actual gameplay text in the foreground.
    tiny=Image.new('RGB',(480,270)); pix=tiny.load()
    for y in range(270):
      for x in range(480):
        x0=(104 if not side else 385)
        v=max(0,1-math.sqrt(((x-x0)/384)**2+((y-121)/255)**2))
        line=(y/270)*.2
        pix[x,y]=tuple(round((13,18,31)[k]+v*(ink[k]*.11)+3*line) for k in range(3))
    bg=tiny.resize((W,H),Image.Resampling.BICUBIC)
    g=ImageDraw.Draw(bg,'RGBA')
    for _ in range(56):
      x,y=r.randrange(W),r.randrange(H); sz=r.choice((1,1,1,2))
      g.ellipse((x,y,x+sz,y+sz),fill=(*ink,r.randrange(25,100)))
    center=(text_x+175,533)
    for width in (330,396,450):
      g.ellipse((center[0]-width,center[1]-width,center[0]+width,center[1]+width),outline=(*ink,20),width=1)
    g.line((82,125,1838,125),fill=(*ink,64),width=1)
    g.line((82,910,1838,910),fill=(*ink,73),width=1)
    g.text((85,958),'LEXORIA   /   ECHOES OF WORDS',font=font(24,lat),fill=(*ink,218))
    g.text((1683,953),f'{idx+1:02d}  /  10',font=font(27,lat),fill=(231,222,208,210))
    g.rounded_rectangle((l-10,157,l+1194,849),radius=17,fill=(15,19,31,255),outline=(*ink,131),width=2)
    b=out/f'bg-{idx}.jpg';bg.save(b,quality=95,subsampling=0)
    fg=Image.new('RGBA',(W,H));t=ImageDraw.Draw(fg)
    t.text((text_x,198),eng,font=font(23,lat),fill=(*ink,255))
    t.rectangle((text_x,250,text_x+51,252),fill=(*ink,255))
    title_font=font(69 if len(title)<8 else 57,book)
    t.text((text_x,331),title,font=title_font,fill=(254,246,223,255),stroke_width=1,stroke_fill=(31,28,44,40))
    for i,line in enumerate(lines):t.text((text_x,467+i*48),line,font=font(29),fill=(225,221,232,255))
    t.text((text_x,737),foot,font=font(20),fill=(*ink,225))
    t.rounded_rectangle((text_x,800,text_x+min(420,(idx+1)*34),803),radius=2,fill=(*ink,189))
    a=out/f'title-{idx}.png';fg.save(a)
    return b,a,l,ink
def render(item):
    idx,ed=item
    key,d,_,_,_,_,_,side=ed
    p=out/f'cut-{idx:02}.mp4'
    if p.is_file() and p.stat().st_size>4096:return p
    ss,ee=take['cuts'][key]
    ss+=.15;ee-=.08
    a=max(.4,ee-ss)
    src=source
    b,t,x,ink=design(idx,ed)
    # The opening can use the older genuine gameplay montage as a moving
    # accent only. All core proof shots below are from the current build.
    if idx==0 and reference and reference.is_file():
        src=reference
        ss=9.8; a=4.2
    args=['-filter_complex_threads',1,'-threads',2,'-ss',f'{ss:.3f}','-t',f'{a:.3f}','-i',src,'-framerate',60,'-i',b,'-framerate',60,'-i',t]
    fw,fh=1184,666
    scale=f'scale={fw}:{fh}:force_original_aspect_ratio=decrease,pad={fw}:{fh}:(ow-iw)/2:(oh-ih)/2:color=0x141929'
    cuts=','.join([f'setpts=(PTS-STARTPTS)*{d/a:.7f}', 'fps=60',scale,'setsar=1','tpad=stop_mode=clone:stop_duration=0.25','format=yuv420p'])
    fgmove="24*(1-min(1,t/0.40))" if side else "-24*(1-min(1,t/0.40))"
    expr=f"[0:v]{cuts}[live];[1:v]format=yuv420p,tpad=stop_mode=clone:stop_duration={d}[back];[back][live]overlay={x}:170:eof_action=repeat:shortest=1[fr];[2:v]format=rgba,tpad=stop_mode=clone:stop_duration={d},fade=t=in:st=0:d=0.32:alpha=1[ttl];[fr][ttl]overlay=x='{fgmove}':y=0:shortest=1[v]"
    p=out/f'cut-{idx:02}.mp4'
    spawn(args+['-filter_complex',expr,'-map','[v]','-t',d,'-an','-c:v','libx264','-preset','veryfast','-crf',25,'-maxrate','2100k','-bufsize','2800k','-threads',2,'-profile:v','high','-pix_fmt','yuv420p','-r',60,'-g',120,'-movflags','+faststart',p])
    print('encoded',p.name,p.stat().st_size,flush=True)
    return p
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
  clips=list(pool.map(render,enumerate(edits)))
(out/'concat.txt').write_text(''.join(f"file '{p}'\n" for p in clips))
spawn(['-f','concat','-safe',0,'-i',out/'concat.txt','-c','copy','-movflags','+faststart',out/'game-silent.mp4'])
spawn(['-ss','0.95','-i',clips[4],'-vf','scale=960:540','-frames:v',1,'-q:v',3,out/'game.jpg'])
