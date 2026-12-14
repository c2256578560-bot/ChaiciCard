const pack = $('pack');
const seal = pack.querySelector('.foil-head');
const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
const reducedMotion = {get matches(){return systemMotion.matches || document.body.classList.contains('quiet')}};
const wait = ms => new Promise(resolve => setTimeout(resolve,reducedMotion.matches ? 0 : ms));
const easeOut = 'cubic-bezier(.19,.84,.21,1)';
const animate = (node,frames,duration,delay=0,easing=easeOut) =>
  node.animate(frames,{duration:reducedMotion.matches ? 0 : duration,delay:reducedMotion.matches ? 0 : delay,fill:'both',easing});

let drag;
let progress = 0;
let strip;
let rewind;
let direction = 1;
const clamp = number => Math.min(1,Math.max(0,number));

// Keep the hit surface in place; two lightweight copies form the paper fold.
// A strip can be pulled from either end, including with the left hand.
function makeStrip(){
  if(strip)return;
  strip=document.createElement('span');
  strip.className='peel';
  strip.setAttribute('aria-hidden','true');
  for(const name of ['attached','loose','fold']){
    const part=seal.cloneNode(true);
    part.classList.add('fragment',name);
    strip.append(part);
  }
  pack.append(strip);
  pack.classList.add('tearing');
}
function bend(p){
  progress=clamp(p);
  const edge=direction>0?progress:1-progress;
  pack.style.setProperty('--break',progress*100+'%');
  pack.style.setProperty('--edge',edge*100+'%');
  pack.style.setProperty('--pull',direction*progress*2.6+'deg');
  pack.style.setProperty('--lift',(-Math.sin(progress*1.5)*29)+'px');
  pack.style.setProperty('--bend',direction*progress*13+'deg');
  pack.style.setProperty('--slide',(direction*progress*progress*18)+'px');
  pack.classList.toggle('pull-left',direction<0);
}
function clearStrip(){
  strip?.remove();strip=null;progress=0;direction=1;
  pack.classList.remove('tearing','pull-left');
  for(const name of ['--pull','--break','--edge','--lift','--bend','--slide'])pack.style.removeProperty(name);
}
function runTear(end,ms){
  const start=performance.now(),from=progress;
  return new Promise(resolve=>{
    function tick(now){
      const t=reducedMotion.matches?1:clamp((now-start)/ms);
      bend(from+(end-from)*(1-(1-t)**2));
      if(t<1)rewind=requestAnimationFrame(tick);
      else resolve();
    }
    rewind=requestAnimationFrame(tick);
  });
}
seal.addEventListener('pointerdown',event=>{
  if(drag||opening||!event.isPrimary||event.button!==0)return;
  cancelAnimationFrame(rewind);
  clearStrip();
  drag={start:event.clientX,previous:event.clientX,time:event.timeStamp,id:event.pointerId,width:seal.getBoundingClientRect().width};
  if(seal.setPointerCapture)seal.setPointerCapture(event.pointerId);
  tearSound.prepare();
  makeStrip();
  bend(0);
});
function moveSeal(event){
  if(!drag||event.pointerId!==drag.id||opening)return;
  const delta=event.clientX-drag.start;
  if(!drag.sign && Math.abs(delta)>4)drag.sign=Math.sign(delta);
  direction=drag.sign||1;
  const elapsed=event.timeStamp-drag.time;
  const distance=(event.clientX-drag.previous)*direction;
  if(elapsed>32 && distance>3){
    tearSound.play('drag',clamp(distance/elapsed));
    drag.previous=event.clientX;drag.time=event.timeStamp;
  }
  bend(delta*direction/(drag.width*.78));
  if(progress>=1){drag=null;openPack(true);}
}
seal.addEventListener('pointermove',moveSeal);
function release(event){
  if(!drag||event.pointerId!==drag.id)return;
  if(event.type==='pointerup')moveSeal(event);
  if(!drag)return;
  drag=null;
  if(event.type==='pointerup' && progress>=.47){openPack(true);return;}
  if(!progress){clearStrip();return;}
  runTear(0,190).then(clearStrip);
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])seal.addEventListener(type,release);
function abortTear(){
  if(drag && !opening){
    const id=drag.id;
    drag=null;
    if(seal.hasPointerCapture?.(id))seal.releasePointerCapture(id);
    clearStrip();
  }
}
window.addEventListener('blur',abortTear);
document.addEventListener('visibilitychange',()=>{if(document.hidden)abortTear();});
document.addEventListener('keydown',event=>{if(event.key==='Escape')abortTear();});
// Native button keyboard/assistive activation emits click.detail === 0.
// An ordinary click, synthetic tap after a cancelled drag, or tap on the art
// must not deduct a pack.
pack.addEventListener('click',event=>{
  if(opening || drag)return;
  if(event.detail===0 && !event.pointerType){
    cancelAnimationFrame(rewind);
    clearStrip();
    openPack();
  }else if(!strip){
    if(!reducedMotion.matches)seal.animate([
      {transform:'translateX(0)'},{transform:'translateX(5px)'},{transform:'translateX(0)'}
    ],{duration:300});
    toast('按住顶部封条，横向撕开');
  }
});

function burst(host,x,y,gold=false){
  if(reducedMotion.matches)return;
  const colors=gold?['#ffeeac','#fff','#ffd16b']:skinColors[profile.skin]||['#6364fa','#f594ae','#ffc434','#4bd0b2','#c38cff'];
  const layer=document.createElement('div');
  layer.className='particles';layer.style.left=x+'px';layer.style.top=y+'px';
  host.append(layer);
  for(let i=0;i<58;i++){
    const bit=document.createElement('i');
    const dx=(Math.random()-.5)*Math.min(innerWidth*1.2,860);
    const dy=-70-Math.random()*225;
    bit.style.background=colors[i%colors.length];
    bit.style.borderRadius=i%3?'2px':'50%';
    layer.append(bit);
    const frames=[];
    for(let j=0;j<=10;j++){
      const t=j/10;
      frames.push({transform:'translate3d('+dx*t+'px,'+(dy*t*3+850*t*t)+'px,0) rotate('+t*(310+i*6)+'deg) rotateY('+t*850+'deg)',opacity:clamp((1-t)*3)});
    }
    animate(bit,frames,940+Math.random()*590,Math.random()*100,'linear');
  }
  setTimeout(()=>layer.remove(),1750);
}
function makeSlot(entry,index){
  const slot=document.createElement('div');
  slot.className='slot';
  const inner=document.createElement('div');inner.className='rotor';
  const back=document.createElement('div');back.className='card-back';
  const face=buildCard(entry,false);
  const title=face.querySelector('h2');
  const meaning=face.querySelectorAll(':scope > p')[1];
  title.classList.add('receipt-word');
  meaning.classList.add('receipt-meaning');
  face.querySelector('.specimen').before(title,meaning);
  slot.classList.add('receipt-slot');
  const inspect=document.createElement('button');
  inspect.className='inspect';inspect.type='button';inspect.textContent='查看 '+entry.word+' 详情';
  inspect.onclick=()=>focusCard(entry);
  face.querySelector('.rank').before(inspect);
  inner.append(back,face);slot.append(inner);
  slot.style.setProperty('--angle',[-4,2,-2,3,-3][index]+'deg');
  return slot;
}
function focusCard(entry){
  $('spotlightTitle').textContent=entry.tier.id==='SSR'?'✦  SSR  ·  '+entry.tier.label:entry.tier.id+'  ·  '+entry.tier.label;
  $('spotlightCard').replaceChildren(fullCard(entry,false));
  $('spotlight').showModal();
  if(entry.tier.id==='SSR')burst($('spotlight'),$('spotlight').clientWidth/2,120,true);
}
async function openPack(fromDrag=false){
  if(opening||$('home').hidden)return;
  if(!qualifiesElementPack($('deckSelect').value,elementSelected)){
    abortTear();clearStrip();
    toast('此元素在当前词库或包型没有足够的词，请更换选择。');
    $('elementPackSelect').focus({preventScroll:true});
    return;
  }
  opening=true;drag=null;cancelAnimationFrame(rewind);
  tearSound.prepare();
  let receipt;
  try {
    receipt=await reservePack();
  } catch {
    clearStrip();opening=false;
    toast('无法保存本次开包，请检查浏览器存储');
    return;
  }
  if(!receipt){
    clearStrip();opening=false;
    updateQuota();
    $('marketNav').click();
    toast(shinySelected?'没有炫卡包，去补给站购买':'今日免费包已用完，明天零点补满');
    return;
  }
  draw=receipt.cards;
  wordArt.diversify(draw);
  revealed=new Set();
  document.body.classList.add('dealing');
  document.querySelector('header').inert=true;
  $('deckSelect').disabled=true;
  $('packType').disabled=true;
  $('elementPackSelect').disabled=true;
  pack.setAttribute('aria-busy','true');
  makeStrip();
  tearSound.play(fromDrag?'finish':'open');
  await runTear(1,fromDrag?165:490);
  document.body.classList.add('unsealed');
  const src=pack.getBoundingClientRect();
  const cx=src.left+src.width/2,cy=src.top+src.height/2;
  const home=$('home');
  const result=$('result');

  startReading(receipt);
  result.hidden=false;
  result.inert=true;
  result.style.setProperty('--header-height',document.querySelector('header').offsetHeight+'px');
  result.classList.add('airborne');
  const peel=animate(strip,[
    {transform:'none'},
    {transform:'translate('+direction*54+'px,-72px) rotate('+direction*16+'deg)',opacity:1,offset:.42},
    {transform:'translate('+direction*175+'px,-115px) rotate('+direction*52+'deg)',opacity:0}
  ],500);
  const drop=animate(pack,[{transform:getComputedStyle(pack).transform},{transform:'translateY(8px) rotate(-3deg) scaleX(.96)',offset:.18},{transform:'translate(26px,470px) rotate(17deg)',opacity:0}],820,30,'cubic-bezier(.44,.06,.68,1)');
  const fades=[...home.querySelectorAll('.intro,.open-actions,.quota-line,.tiers')].map(el=>animate(el,[{opacity:1},{opacity:0}],290,135));
  burst(document.body,cx,cy-src.height*.31);
  const back=document.createElement('div');
  back.className='flying-back';
  document.body.append(back);
  const flight=animate(back,[
    {transform:'translate('+cx+'px,'+cy+'px) rotate(-4deg) scale(.68)',opacity:0},
    {transform:'translate('+cx+'px,'+(cy-100)+'px) rotate(4deg) scale(.78)',opacity:1,offset:.36},
    {transform:'translate(50vw,43svh) rotate(-7deg) scale(1)',opacity:1,offset:.79},
    {transform:'translate(50vw,43svh) rotateY(90deg)',opacity:0}
  ],910);
  await flight.finished;
  back.remove();
  home.hidden=true;
  result.classList.remove('airborne');
  window.scrollTo(0,0);
  for(const animation of [peel,drop,...fades])animation.cancel();
  clearStrip();
  refreshCount();
  readAt(0);
  result.inert=false;
  document.querySelector('header').inert=false;
  $('deckSelect').disabled=false;
  $('packType').disabled=false;
  $('elementPackSelect').disabled=false;
  pack.removeAttribute('aria-busy');
  document.body.classList.remove('dealing','unsealed');
  opening=false;
  updateQuota();
  if(!fromDrag) $('nextCard').focus({preventScroll:true});
}
$('again').onclick=()=>{
  draw=[];show('home');
  if(!reducedMotion.matches)pack.animate([{opacity:0,transform:'translate(70px,40px) rotate(14deg)'},{opacity:1,transform:'rotate(-3deg)'}],{duration:480,easing:easeOut});
  pack.focus({preventScroll:true});
};
$('revealAll').onclick=()=>$('albumNav').click();
document.addEventListener('pointermove',event=>{
  if(reducedMotion.matches||opening||drag||event.pointerType==='touch')return;
  const el=event.target.closest('.card,.pack');
  if(!el)return;
  const rect=el.getBoundingClientRect();
  const x=clamp((event.clientX-rect.left)/rect.width),y=clamp((event.clientY-rect.top)/rect.height);
  el.style.setProperty('--tilt',(x-.5)*19+'deg');
  el.style.setProperty('--pitch',(.5-y)*14+'deg');
  el.style.setProperty('--gloss',x*100+'%');
  el.style.setProperty('--light',y*100+'%');
});
document.addEventListener('pointerout',event=>{
  const el=event.target.closest('.card,.pack');
  if(el&&!el.contains(event.relatedTarget))for(const key of ['--tilt','--pitch','--gloss','--light'])el.style.removeProperty(key);
});
