let readingIndex = 0;
let currentReceipt;
function fullCard(entry,practice=true){
  const card=buildCard(entry,practice);
  card.classList.add('expanded-word');
  card.querySelector('.card-top').append(starButton(entry));
  const [kind,info,example,translation]=entry.study || notes[entry.key] || notes[entry.word.toLowerCase()];
  const content=document.createElement('div');
  content.className='word-content';
  const line=(tag,value)=>{
    const node=document.createElement(tag);
    node.textContent=value;
    content.append(node);
    return node;
  };
  line('b',kind+(entry.phrase?' · 复合真言':' · 基础源词'));
  line('p',info);
  if(example && translation){
    line('b',entry.deck==='cet6' && !/[.!?]['"’”]?$/.test(example.trim()) ? '用法示例' : '例句');
    line('div',example).lang=decks[entry.deck].voice;
    line('p',translation);
  }
  if(entry.phrase){
    line('b','试卷转录 · 非官方');
    for(const ref of entry.sources){
      const link=line('a',ref.label);
      link.href=ref.url;link.target='_blank';link.rel='noopener noreferrer';
    }
  }
  card.querySelector('.rank').before(content);
  const art=card.querySelector('.specimen');
  for(let i=0;i<9;i++){
    const spark=document.createElement('i');
    spark.textContent='✦';
    spark.style.left=(5+(i*43)%89)+'%';
    spark.style.top=(4+(i*37)%70)+'%';
    spark.style.animationDelay=-i*.31+'s';
    art.append(spark);
  }
  const remix=document.createElement('button');
  remix.type='button';
  remix.className='remix';
  remix.textContent='换张图';
  remix.addEventListener('click',()=>{
    wordArt.change(entry);
    if(!reducedMotion.matches)art.animate([{opacity:.42},{opacity:1}],{duration:320});
  });
  art.append(remix);
  return card;
}
function startReading(receipt){
  currentReceipt=receipt;
  $('result').classList.add('reading');
  $('reader').hidden=false;
  $('activeWord').replaceChildren();
  $('cards').replaceChildren();
}
function readAt(index){
  const entry=draw[index];
  if(!entry)return;
  const forward=index>=readingIndex;
  readingIndex=index;
  const card=fullCard(entry);
  const first=!revealed.has(index);
  revealed.add(index);
  card.querySelector('.card-top span').textContent+=currentReceipt.reviewPicks?.has(entry.key)?' · 错词优先':currentReceipt.fresh.has(entry.key)?' · 新词':' · 复习';
  $('activeWord').replaceChildren(card);
  $('readCount').textContent=decks[entry.deck].title+'  ·  '+(index+1)+' / '+draw.length;
  $('readDots').replaceChildren(...draw.map((item,i)=>{
    const dot=document.createElement('i');
    if(i<=index)dot.className='lit';
    return dot;
  }));
  $('previous').disabled=index===0;
  $('nextCard').textContent=index===draw.length-1?'查看整包':'下一张';
  window.scrollTo(0,0);
  tearSound.flip(entry.tier.id==='SSR');
  if(!reducedMotion.matches){
    card.animate([
      {opacity:.2,transform:'perspective(950px) translateY(42px) rotateY('+(forward?-78:78)+'deg) scale(.82)'},
      {opacity:1,transform:'perspective(950px) translateY(-5px) rotateY(4deg) scale(1.015)',offset:.73},
      {opacity:1,transform:'none'}
    ],{duration:520,easing:easeOut});
    if(first && entry.tier.id==='SSR')burst(document.body,innerWidth/2,innerHeight*.34,true);
  }
}
function finishReading(){
  $('result').classList.remove('reading');
  $('reader').hidden=true;
  $('activeWord').replaceChildren();
  const slots=draw.map(makeSlot);
  for(const slot of slots)slot.classList.add('turned');
  $('cards').replaceChildren(...slots);
  const fresh=currentReceipt.fresh.size;
  const priority=currentReceipt.reviewPicks?.size||0;
  $('revealStatus').textContent='新词 '+fresh+' · 复习 '+(draw.length-fresh)+(priority?'（错词 '+priority+'）':'')+' · +'+fresh*2+' 金币 · '+(currentReceipt.shiny?'炫包库存 '+shinyStock():'普通包可开 '+(remaining()+extras()))+' 包';
  window.scrollTo(0,0);
  $('again').focus({preventScroll:true});
}
$('previous').onclick=()=>readAt(readingIndex-1);
$('nextCard').onclick=()=>{
  if(readingIndex===draw.length-1)finishReading();
  else readAt(readingIndex+1);
};
let swipe;
$('activeWord').addEventListener('touchstart',e=>{
  swipe=e.touches.length===1?e.touches[0]:null;
},{passive:true});
$('activeWord').addEventListener('touchend',e=>{
  if(!swipe)return;
  const dx=e.changedTouches[0].clientX-swipe.clientX;
  const dy=e.changedTouches[0].clientY-swipe.clientY;
  swipe=null;
  if(Math.abs(dx)>65 && Math.abs(dx)>Math.abs(dy)*2)$(dx<0?'nextCard':'previous').click();
},{passive:true});
document.addEventListener('keydown',e=>{
  if(opening||$('result').hidden||$('reader').hidden||document.querySelector('dialog[open]')||e.repeat)return;
  if(e.key==='ArrowRight')$('nextCard').click();
  if(e.key==='ArrowLeft')$('previous').click();
});

{
  const button=$('battleFromReader');
  const available=()=>!opening&&!button.disabled&&!$('result').inert&&!$('result').hidden&&!$('reader').hidden;
  button.addEventListener('click',()=>{
    if(available())show('battle',{fromPack:true});
  });
  let tap;
  const drift=(point,start)=>Math.hypot(point.clientX-start.x,point.clientY-start.y)>10;
  button.addEventListener('touchstart',e=>{
    const pt=e.touches[0];
    tap=available()&&e.touches.length===1?{id:pt.identifier,x:pt.clientX,y:pt.clientY,time:e.timeStamp}:null;
  },{passive:true});
  button.addEventListener('touchmove',e=>{
    const pt=e.touches[0];
    if(tap&&(e.touches.length!==1||pt.identifier!==tap.id||drift(pt,tap)))tap=null;
  },{passive:true});
  button.addEventListener('touchcancel',()=>{tap=null;},{passive:true});
  button.addEventListener('touchend',e=>{
    const start=tap;
    tap=null;
    const pt=e.changedTouches[0];
    if(!start||!e.cancelable||e.touches.length||e.changedTouches.length!==1||
       pt.identifier!==start.id||e.timeStamp-start.time>500||drift(pt,start)||
       !button.contains(document.elementFromPoint(pt.clientX,pt.clientY))||
       !available())return;
    // A quick tap after tearing may not receive a browser-generated click.
    // Cancel this tap's compatibility click and use the button's usual path.
    e.preventDefault();
    button.click();
  },{passive:false});
}
