import React from 'react'
import {AbsoluteFill as Fill, Composition,registerRoot,useCurrentFrame as frame,Img,staticFile} from 'remotion'
const B='#4136eb',D='#171635',L='#dcff65',W='#fffef8'
const clamp=x=>Math.max(0,Math.min(1,x)),e=(x,n=15)=>1-(1-clamp(x/n))**3,q=(x,n=15)=>.5-.5*Math.cos(Math.PI*clamp(x/n)),pop=x=>e(x,16)+.12*Math.sin(clamp(x/16)*Math.PI*2)*Math.sin(clamp(x/16)*Math.PI)
const box=(x,y,w,h)=>({position:'absolute',left:x,top:y,width:w,height:h})
function At({x=540,y=960,s=1,r=0,a=1,children,css={}}){return <div style={{position:'absolute',left:x,top:y,opacity:clamp(a),transform:'translate(-50%,-50%) rotate('+r+'deg) scale('+s+')',...css}}>{children}</div>}
const arr=n=>Array.from({length:n},(_,i)=>i)
const words='protect create improve learn reduce support education prepare remember provide increase develop'.split(' '),cn='保护 创造 改善 学习 减少 支持 教育 准备 记住 提供 增加 发展'.split(' '),tier='N R SR SSR SR R R N R R SR R'.split(' ')
const colors={N:'#107a63',R:'#1968ce',SR:'#8632dc',SSR:'#ac5400'},tints={N:'#acf3da',R:'#8fd5ff',SR:'#e3b0ff',SSR:'#ffdc67'}
const star=(size,c)=> <svg width={size} height={size} viewBox="0 0 100 100"><path fill={c} d="M50 0 Q54 46 100 50 Q54 54 50 100 Q46 54 0 50 Q46 46 50 0"/></svg>
function Burst({t,gold=false,y=930}){return t<0||t>51?null:arr(49).map(i=>{let h=i*2.4,d=(310+i%9*74)*e(t,29);return <At key={i} x={540+Math.cos(h)*d} y={y+Math.sin(h)*d+t*t*.14} r={i+t*(i%8)} a={1-q(t-20,30)}>{i%4? <div style={{width:10+i%6,height:26+i%22,background:(gold?['#ffcd48','#f59322',W]:[B,L,'#fe7faf','#8f78ff'])[i%3],borderRadius:3}}/>:star(68,gold?'#ffba08':B)}</At>})}
function Shine({t}){return <Fill style={{background:'linear-gradient(115deg,transparent 39%,#fff3 44%,#fffc 48%,#fff2 50%,transparent 59%)',transform:'translateX('+((t%52)/52*360-180)+'%)',opacity:.68}}/>}
function Pack({t}){
let u=q(t-70,20),v=q(t-88,17)
const ribs='repeating-linear-gradient(90deg,#fff4 0px,transparent 3px,#16118655 6px,transparent 10px)'
return <div style={{width:450,height:648,position:'relative',color:'white',letterSpacing:0}}>
<div style={{...box(0,69,450,579),overflow:'hidden',background:'linear-gradient(112deg,#191aab,#4245f4 10%,#2220bd 34%,#4846f5 55%,#151696 94%,#5654fc)',boxShadow:'0 25px 50px #11076c42',borderRadius:4}}>
<div style={{...box(25,20,400,64),display:'flex',justifyContent:'space-between',fontSize:47,alignItems:'center'}}>CET—4 <span style={{fontSize:27}}>拆词Card</span></div>
<Img src={staticFile('knot.webp')} style={box(35,88,380,380)}/>
<div style={{...box(27,500,396,44),fontSize:21,display:'flex',justifyContent:'space-between'}}>真题词汇收藏包 <span>5 CARDS</span></div>
<div style={{...box(0,550,450,29),background:ribs}}/><Shine t={t}/></div>
{[0,1].map(i=><div key={i} style={{...box(0,0,450,71),background:ribs+',linear-gradient(105deg,#2826d7,#6e6ffd,#161298)',fontSize:25,padding:'15px 24px',borderBottom:'3px dashed #eee',clipPath:i?'inset(0 '+100*(1-u)+'% 0 0)':'inset(0 0 0 '+u*100+'%)',transformOrigin:u*100+'% bottom',transform:i?'translate('+v*660+'px,'+(-v*460)+'px) rotate('+(u*18+v*72)+'deg)':'',opacity:i?1-v:1}}>向右撕开　　 　　　›　›　›</div>)}
{t>48&&t<95&&<At x={20+425*u} y={36} a={e(t-48,6)-q(t-87,7)}><div style={{width:76,height:76,borderRadius:80,border:'6px solid white',background:'#fff8',boxShadow:'0 0 0 18px #ffffff45'}}/></At>}
</div>}
function Card({i,t,mini=false}){
const k=tier[i],c=colors[k],p=tints[k]
return <div style={{width:690,height:mini?710:900,position:'relative',overflow:'hidden',borderRadius:54,padding:38,background:'linear-gradient(142deg,'+p+',white 52%,'+p+')',border:'7px solid white',boxShadow:mini?'0 14px 30px #100d5722':'0 36px 65px #160c5a35,0 0 0 4px '+p}}>
<div style={{display:'flex',alignItems:'center',justifyContent:'space-between',fontSize:30,color:c}}><b style={{background:c,color:W,fontSize:43,borderRadius:50,padding:'6px 30px',fontStyle:'italic'}}>{k}</b> {({N:'拓展',R:'常考',SR:'高频',SSR:'超高频'})[k]} · CET-4</div>
<div style={{position:'relative',height:312,borderRadius:30,overflow:'hidden',marginTop:26}}><Img src={staticFile(i+'.jpg')} style={{width:'100%',height:'100%',objectFit:'cover'}}/>{!mini&&<><Shine t={t+18}/>{arr(i===3?14:4).map(j=><At key={j} x={38+j*173%530} y={32+j*97%264} s={.65+.48*Math.sin(j+t*.21)}>{star(24+j%4*13,'white')}</At>)}</>}</div>
<div style={{fontSize:words[i].length>7?94:116,letterSpacing:-5,marginTop:10}}>{words[i]}</div>
<div style={{fontSize:48}}>{i===6?'n.':'v.'} {cn[i]}</div>
{!mini&&<><div style={{...box(38,727,600,2),background:c,opacity:.4}}/><div style={{...box(38,766,600,65),fontSize:37,color:c}}>{['protect the earth','create a story','improve your English','learn from mistakes','reduce costs'][i]}　{['保护地球','创作故事','提高英语','从错误中学习','降低成本'][i]}</div></>}
</div>}
function Title({t,small,children,light=false}){return <At y={252+50*(1-e(t))} a={e(t,7)} css={{textAlign:'center',fontSize:94,letterSpacing:-4,color:light?W:D}}><div style={{fontSize:36,letterSpacing:4,marginBottom:14,color:light?L:'#605b85'}}>{small}</div>{children}</At>}
function Scene(){const f=frame(),a=q(f-87,24),b=q(f-226,17),d=q(f-285,18),z=q(f-534,19)
const bg='radial-gradient(ellipse at '+(18+10*Math.sin(f/35))+'% 25%,#fffdec,transparent 60%),radial-gradient(at 90% 70%,#ffded9,transparent 58%),linear-gradient(145deg,#b9baff,#eeeaff 60%,#b5caff)'
return <Fill style={{fontFamily:'Arial,"Noto Sans CJK SC",sans-serif',background:bg,color:D,fontWeight:700,whiteSpace:'nowrap',overflow:'hidden'}}>
{f<240&&<>
{arr(3).map(i=><At key={i} y={1040} r={-25+i*20+f*.15}><div style={{width:1450+i*250,height:840+i*210,borderRadius:'50%',border:'3px solid #ffffffaa'}}/></At>)}
{f<104&&<><At y={1060+260*(1-e(f,20))+40*a} r={-6*(1-e(f,24))} s={.92+.08*e(f,20)+a*.25} a={1-a}><div style={{width:620,height:1340,background:'#111',padding:15,borderRadius:92,border:'5px solid #595862',boxShadow:'0 44px 80px #25175150'}}><Img style={{width:'100%',height:'100%',borderRadius:73}} src={staticFile('home.jpg')}/></div></At>
<At y={944+260*(1-e(f,20))+14*Math.sin(f*.12)+620*a} r={-6+4*Math.sin(f*.09)+10*a} s={.69+.46*q(f-44,18)+.08*Math.sin(f*.08)} a={1-a}><Pack t={f}/></At>
{f<48?<Title t={f+7} small="今天的四级单词">要不要<span style={{color:B}}>拆着背？</span></Title>:<Title t={f-47} small="手指按住封口">向右<span style={{color:B}}>一撕 →</span></Title>}</>}
{f>=92&&<><Burst t={f-92}/><Burst t={f-184} gold/>
{f>=105&&(f<168?<Title t={f-104} small="一包五张 · 逐张揭晓">下一张<span style={{color:B}}>是什么？</span></Title>:<Title t={f-168} small="按四级真题考频分级">超高频 <span style={{color:'#a85600'}}>SSR</span></Title>)}
{[3,2,1,0].map(i=>{let t=f-96-i*29,h=q(t-21,10);return t<0||h===1&&i<3?null:<At key={i} x={540-(i===3?0:1100*h)} y={977+550*(1-e(t))+b*400} r={-15*(1-e(t))+(i===3?3*Math.sin(t*.09):-22*h)} s={.24+.76*pop(t)+b*.4} a={1-b} css={{transform:'translate(-50%,-50%) perspective(1800px) rotateY('+(-76*(1-e(t,13)))+'deg) rotate('+(-15*(1-e(t))+(i===3?3*Math.sin(t*.09):-22*h))+'deg) scale('+(.24+.76*pop(t)+b*.4)+')'}}><Card i={i} t={t}/></At>})}
<At y={1585} css={{display:'flex',gap:18}}>{arr(5).map(j=><div key={j} style={{width:68,height:13,borderRadius:12,background:f>=96+j*29&&j<4?B:'#fff'}}/>)}</At></>}
</>}
{f>=226&&f<304&&<Fill style={{opacity:b,background:'#d4ccff',transform:'scale('+(1.25-.25*b+d*.5)+')'}}>
<At r={-14}>{arr(25).map(j=><At key={j} x={(j%5-2)*373} y={(Math.floor(j/5)-2)*386+((j%5)%2?1:-1)*(f-261)*4} s={.51}><Card mini i={(j*7)%12}/></At>)}</At>
<At s={pop(f-231)} css={{background:'#fffef8f5',borderRadius:64,padding:'56px 88px',fontSize:59,textAlign:'center',boxShadow:'0 18px 50px #180f5533'}}>每日免费<div style={{fontSize:177,lineHeight:1.14,color:B,letterSpacing:-6}}>50 <span style={{fontSize:90}}>包</span></div></At></Fill>}
{f>=285&&f<552&&<Fill style={{background:'radial-gradient(at 85% 10%,#6a5afa,#3022ce 62%,#19147b)',clipPath:'circle('+(d*120)+'% at 50% 50%)'}}>
{f<435?<><Title light t={f-291} small="第 5 张  /  5">把<span style={{color:L}}>单词</span>也拆开</Title>
<At y={1000+350*(1-e(f-292))} r={-10*(1-e(f-294))} s={.85+.15*pop(f-292)}><div style={{background:W,width:892,height:1130,borderRadius:60,padding:45,boxShadow:'0 42px 80px #12094975'}}>
<div style={{overflow:'hidden',height:350,borderRadius:34,position:'relative'}}><Img style={{width:'100%'}} src={staticFile('4.jpg')}/><Shine t={f}/><At x={86} y={68} css={{background:'#fff',color:B,padding:'6px 27px',borderRadius:54,fontSize:45}}>SR</At></div>
{[0,1].map(i=>{let k=q(f-321);return <React.Fragment key={i}><At x={i?527+59*k:264-59*k} y={492} css={{fontSize:160,letterSpacing:-6,color:i?D:B}}>{i?'duce':'re'}</At><At x={i?586:205} y={641} a={e(f-328-6*i)} css={{background:i?'#e3ddff':L,fontSize:44,padding:'7px 45px',borderRadius:50}}>{i?'引导':'回'}</At></React.Fragment>})}
<At x={335} y={499} s={pop(f-323)} css={{fontSize:68,color:'#8a85ac'}}>+</At>
<At x={446} y={780} a={e(f-352)} css={{fontSize:51}}>往回引 <span style={{color:B}}>→ 减少</span></At>
<At x={446} y={969+42*(1-e(f-369))} a={e(f-369)} css={{fontSize:47,borderTop:'2px solid #c9c4eb',paddingTop:35,textAlign:'center'}}>It helps to <span style={{color:B}}>reduce</span> travel expenses.<div style={{fontSize:39,marginTop:15,fontWeight:400}}>它有助于减少差旅费用。</div></At>
</div></At></>:<>
<Title light t={f-434} small="现在，遮住答案">还记得<span style={{color:L}}>怎么拼？</span></Title>
<At s={.81+.19*pop(f-434)} y={942} css={{background:W,width:940,height:850,borderRadius:60,padding:54,textAlign:'center',fontSize:49}}>
<div style={{fontSize:34,color:B}}>拼写复习</div><div style={{fontSize:89,margin:'22px 0 45px'}}>v. 减少</div>
<div style={{display:'flex',gap:13,justifyContent:'center'}}>{[...'reduce'].map((l,j)=><div key={j} style={{width:120,height:155,borderRadius:22,background:f>=506?L:'#e9e7ff',color:B,fontSize:106,lineHeight:'148px'}}><div style={{transform:'scale('+pop((f-460-j*7)*2)+')'}}>{l}</div></div>)}</div>
<div style={{marginTop:70,color:f>=506?'#087556':'#76718b'}}>{f>=506?'✓  拼写正确':'It helps to ______ travel expenses.'}</div><div style={{marginTop:40,fontSize:40,color:'#a76804',opacity:e(f-508)}}>今日首次拼对　+5 金币</div></At>
<Burst t={f-506} gold/></>}
</Fill>}
{f>=534&&<Fill style={{clipPath:'circle('+(z*110)+'% at 50% 60%)',background:'radial-gradient(ellipse at 50% 35%,#716bff,#3629e1 59%,#1b147e)',color:W}}>
{arr(15).map(i=><At key={i} x={50+i*537%1010} y={80+i*157%1640} s={.6+.34*Math.sin(i+f*.1)}>{star(28+i%5*15,i%2?L:W)}</At>)}
{[0,3].map((i,j)=><At key={i} x={540+(j?1:-1)*245*e(f-558,23)} y={730} s={.53} r={(j?1:-1)*20*e(f-558,23)}><Card i={i} mini/></At>)}
<At y={628+Math.sin(f*.09)*19} s={1.14*pop(f-540)} r={-7+3*Math.sin(f*.06)}><Pack t={f}/></At>
<At y={1220+80*(1-e(f-555))} a={e(f-555)} css={{fontSize:169,letterSpacing:-7}}>拆词<span style={{color:L,fontStyle:'italic'}}>Card</span></At>
<At y={1430} a={e(f-568)} css={{fontSize:57,letterSpacing:3}}>拆一包，记住五个词。</At>
<At y={1610} s={pop(f-580)} css={{fontSize:45,color:D,background:L,borderRadius:86,padding:'24px 72px'}}>去拆今天的第一包 →</At>
</Fill>}
</Fill>}
registerRoot(()=> <Composition id="Card" component={Scene} width={1080} height={1920} fps={30} durationInFrames={630}/>)
