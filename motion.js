const pack = $('pack');
const seal = pack.querySelector('.foil-head');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const wait = ms => new Promise(resolve => setTimeout(resolve,reducedMotion.matches ? 0 : ms));
const easeOut = 'cubic-bezier(.19,.84,.21,1)';
const animate = (node,frames,duration,delay=0,easing=easeOut) =>
  node.animate(frames,{duration:reducedMotion.matches ? 0 : duration,delay:reducedMotion.matches ? 0 : delay,fill:'both',easing});

let drag;
let draggedSeal = false;
let progress = 0;
let strip;
let slices = [];
let rewind;
const clamp = number => Math.min(1,Math.max(0,number));

function makeStrip(){
  if(strip)return;
  strip=document.createElement('span');
  strip.className='peel';
  strip.ariaHidden='true';
  for(let i=0;i<32;i++){
    const part=seal.cloneNode(true);
    part.className='foil-head fragment';
    part.style.clipPath='inset(0 '+Math.max(0,100-(i+1)*3.125-.24)+'% 0 '+i*3.125+'%)';
    strip.append(part);
    slices.push(part);
  }
  pack.append(strip);
  pack.classList.add('tearing');
}
function bend(p){
  progress=clamp(p);
  for(const [i,part] of slices.entries()){
    const distance=Math.max(0,progress-(i+.5)/32);
    const lift=Math.sin(distance*1.75);
    part.style.transform='translate3d('+(distance*distance*79)+'px,'+(-lift*53+distance*distance*24)+'px,0)';
    part.style.opacity=1-.24*distance;
  }
  pack.style.setProperty('--break',progress*100+'%');
  pack.style.setProperty('--pull',progress*3+'deg');
}
function clearStrip(){
  strip?.remove();strip=null;slices=[];progress=0;
  pack.classList.remove('tearing');
  pack.style.removeProperty('--pull');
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
  if(opening||!event.isPrimary||event.button!==0)return;
  cancelAnimationFrame(rewind);
  draggedSeal=false;
  drag={start:event.clientX,previous:event.clientX,time:event.timeStamp,id:event.pointerId};
  seal.setPointerCapture(event.pointerId);
  tearSound.prepare();
  makeStrip();
});
seal.addEventListener('pointermove',event=>{
  if(!drag||event.pointerId!==drag.id||opening)return;
  const delta=event.clientX-drag.start;
  if(Math.abs(delta)>5)draggedSeal=true;
  const elapsed=event.timeStamp-drag.time;
  if(elapsed>32 && event.clientX-drag.previous>3){
    tearSound.play('drag',clamp((event.clientX-drag.previous)/elapsed));
    drag.previous=event.clientX;drag.time=event.timeStamp;
  }
  bend(delta/(pack.clientWidth*.76));
  if(progress>=1){drag=null;openPack(true);}
});
function release(event){
  if(!drag||event.pointerId!==drag.id)return;
  drag=null;
  if(event.type==='pointerup' && progress>=.46){openPack(true);return;}
  if(!draggedSeal){clearStrip();return;}
  runTear(0,210).then(clearStrip);
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])seal.addEventListener(type,release);
pack.addEventListener('pointerdown',()=>{if(!opening)draggedSeal=false;},true);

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
  const face=buildCard(entry);
  if(entry.word.length>9)face.querySelector('h2').classList.add('long');
  const inspect=document.createElement('button');
  inspect.className='inspect';inspect.textContent='查看词卡';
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
  updateQuota();
  if(!receipt){
    clearStrip();opening=false;
    $('marketNav').click();
    toast('今日免费包已用完，明天零点补满');
    return;
  }
  draw=receipt.cards;
  wordArt.diversify(draw);
  revealed=new Set();
  document.body.classList.add('dealing');
  document.querySelector('header').inert=true;
  $('deckSelect').disabled=true;
  $('open').disabled=true;
  makeStrip();
  tearSound.play(fromDrag?'finish':'open');
  await runTear(1,fromDrag?130:430);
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
  const peel=animate(strip,[{transform:'none'},{transform:'translate(175px,-115px) rotate(52deg)',opacity:0}],500);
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
  $('open').disabled=false;
  document.body.classList.remove('dealing','unsealed');
  opening=false;

}
$('again').onclick=()=>{
  draw=[];show('home');
  if(!reducedMotion.matches)pack.animate([{opacity:0,transform:'translate(70px,40px) rotate(14deg)'},{opacity:1,transform:'rotate(-7deg)'}],{duration:480,easing:easeOut});
  pack.focus({preventScroll:true});
};
$('revealAll').onclick=()=>$('albumNav').click();
document.addEventListener('pointermove',event=>{
  if(reducedMotion.matches||opening)return;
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
