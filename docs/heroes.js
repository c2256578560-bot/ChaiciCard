// Careers follow the existing spelling log. No duplicate XP ledger or save conversion.
(() => {
const jobs=[
 ['博识者','群星注疏','每 10 个不同的已学词升一级','连招额外伤害','#805be6','#65e6f5'],
 ['速记法师','流时刻印','每级需累计 2 个学习日和 8 个不同的已学词','每回合首次答对回复生命','#1789a2','#8dfbe3'],
 ['圣词誓者','曙光祈愿','每 40 点收藏值升一级 · N / R / SR / SSR 分别计 1 / 2 / 4 / 8 点','答对 SR / SSR 词卡获得护盾','#ba4d52','#ffdf81']
];
const key='chaici-active-hero-v1';
let active=0;
function load(){
 const id=profile.towerRun?.heroId ?? profile.towerHeroId;
 if([0,1,2].includes(id)){active=id;return}
 // The pre-expedition save kept its selection in a separate key. Read it
 // only as a fallback; do not reroll an old hand or discard a pending quiz.
 let legacy=0;
 try{legacy=Number(localStorage.getItem(key))}catch{}
 active=[1,2].includes(legacy)?legacy:0;
}
load();
function stats(id=active){
 const days=Object.values(profile.days).filter(d=>d?.correct?.length).length;
 let points=0;
 if(id===2)for(const k of collection)points+=({N:1,R:2,SR:4,SSR:8})[byKey.get(k)?.tier.id]||0;
 const tasks=[[[learned.size,10,'词']],[[days,2,'天'],[learned.size,8,'词']],[[points,40,'收藏值']]][id];
 const level=Math.min(10,1+Math.min(...tasks.map(([n,step])=>Math.floor(n/step))));
 return {id,level,tasks,name:jobs[id][0],power:Math.min(3,Math.ceil(level/3))};
}
let serial=0;
function model(id){
 const [, , , ,coat,gem]=jobs[id],uid='robe'+(++serial);
 const hair=['#393268','#f1efff','#ffd58a'][id];
 const crown=[
 '<path fill="#44348c" d="M30 44L7 24 57 9 110 23 70 43Z"/><path fill="#9566fa" d="M7 24L57 9 110 23 59 32Z"/><path stroke="#ffd781" fill="none" d="M60 21L23 25V54"/><path fill="#ffdb83" d="M22 48l-6 15 11 1z"/>',
 '<path fill="#22496f" d="M27 48Q33 13 8 10Q58 1 85 39L107 47Q65 58 9 42Z"/><path fill="#2cbcbf" d="M29 31L76 23 86 37 27 42Z"/><path fill="#ffffb6" d="M60 17l4 10 10 3-10 3-4 10-4-10-9-3 9-3Z"/>',
 '<ellipse cx="53" cy="16" rx="34" ry="9" fill="none" stroke="#ffed97" stroke-width="4"/><path fill="#ffe28e" d="M31 44L19 15 48 34 68 9 75 33 97 22 86 51Z"/><path fill="#ee786e" d="M68 22l6 12-7 7-6-7Z"/>'
 ][id];
 const prop=[
 '<path d="M83 85l16 5 17-10v23l-16 9-17-5z" fill="#9a5e35"/><path d="M81 82l18 4 16-10v23l-16 9-18-5z" fill="#fff5c4"/><path d="M99 86v22m-13-19 8 2m-8 5 8 2m10-8 7-5m-7 12 7-5" fill="none" stroke="#aa7349" stroke-width="2"/>',
 '<path stroke="#f8cc7e" stroke-width="5" d="M89 133L105 57"/><path fill="#81fff4" d="M106 39l11 14-13 18-11-15z"/><path d="M106 39l-2 21-7-4z" fill="white"/>',
 '<path fill="#fff5d2" d="M78 89l19-11 17 6q2 28-14 40-19-6-22-35Z"/><path fill="#a74455" d="M84 92l14-8 11 4q1 17-10 29-13-8-15-25Z"/><path fill="#ffe097" d="M98 88l3 9 6 1-6 3-2 10-3-10-7-1 7-3Z"/>'
 ][id];
 return `<svg class="avatar" viewBox="0 0 126 158" aria-hidden="true"><defs><linearGradient id="${uid}" x2=".75" y2="1"><stop stop-color="${coat}"/><stop offset="1" stop-color="#241e50"/></linearGradient></defs>
 <ellipse cx="61" cy="147" rx="42" ry="6" fill="#15132a66"/>
 <g stroke="#282043" stroke-width="2.4" stroke-linejoin="round">
 <g class="legs" fill="#35294d"><path d="M45 113l-13 24q-3 10 5 10h18l-1-7-5-4 15-19M65 115l8 31h23q5-7-9-11l-4-24"/></g>
 <g class="torso"><path class="cape" fill="${coat}" d="M51 77Q21 88 6 131l18-7-2 11 45-13Z"/>
 <path fill="url(#${uid})" d="M48 75Q39 83 36 106l-9 23 29 2 9-10 7 10 20-5-11-50Z"/>
 <path fill="#fff4e8" d="M55 77l10 32 11-32"/><path fill="#ffd388" d="M41 106l42-3 2 6-45 5Z"/>
 <g class="backArm"><path fill="${coat}" d="M47 84Q29 82 26 110l17 4 9-22"/><circle fill="#ffdab7" cx="34" cy="113" r="7"/></g>
 <g class="head"><path fill="${hair}" d="M29 77Q21 39 39 30 87 6 97 60L87 77Z"/>
 <path fill="#ffdab7" d="M40 52Q77 27 93 48l2 13q4 22-26 22-29 0-29-31"/>
 <path fill="${hair}" d="M31 76q-16-14-3-37 13-25 47-15 25 6 24 29l-16-9 4 11-22-11q-3 11-17 17l-1 14-11-9z"/>
 <path d="M63 57v9m24-10v8" fill="none" stroke-width="5" stroke-linecap="round"/><path d="M72 71q4 3 8-1" fill="none" stroke-width="1.8"/>
 ${id===0?'<g fill="none" stroke="#805638" stroke-width="2"><circle cx="63" cy="62" r="10"/><circle cx="87" cy="61" r="9"/><path d="M73 61h5"/></g>':''}
 ${crown}</g>
 <path fill="${gem}" d="M42 78l23 6 17-7-7 13-12 4z"/>
 <g class="castArm"><path fill="${coat}" d="M73 86l22 7-5 16-20-9"/>${prop}<circle fill="#ffd8af" cx="90" cy="101" r="6"/></g></g></g></svg>`;
}
const fx={
 strike:['#ff8960','<path d="M-26 16Q-48-9-12-50L-8-12Q20-31 14-66Q61-1 22 23Z"/>'],
 guard:['#f4bb67','<path d="M-41 21l-9-32 19-20 16 52M-20 21l8-68 25-19 10 87M22 21l7-44 19-11 1 55Z"/>'],
 drain:['#73dfff','<path d="M-53 6Q-21-61 25-35Q-21-26 20 2L56-6Q15 51-53 6Z"/><circle cx="29" cy="-36" r="7"/>'],
 boost:['#ffe589','<path d="M0-70L10-10 55 0 10 10 0 59-10 10-55 0-10-10Z"/>'],
 link:['#c59aff','<path d="M19-79L-35 2-4-5-20 47 36-23 6-18Z"/>'],
 haste:['#76ffbf','<path fill="none" stroke-width="7" d="M-65-15Q41-52 42-10T-16 5M-60 12Q16 40 65 2M-32 30Q8 52 39 25"/>'],
 frost:['#acf6ff','<path d="M0-64L11-21 51-37 25 0 51 37 11 21 0 64-11 21-51 37-25 0-51-37-11-21Z"/>']
};
const poses={
 assault:['translate(0,0)','translate(-12%,5%) rotate(-12deg)','translate(118%,0) rotate(17deg)','translate(98%,0)','none'],
 guard:['none','translate(-8%,9%) scaleY(.88)','translate(9%,5%)','translate(-5%,6%)','none'],
 insight:['none','translateY(-14%)','translateY(-20%) rotate(-7deg)','translateY(-10%)','none'],
 support:['none','translateY(6%) scaleY(.94)','translateY(-9%)','translateY(-4%)','none'],
 vanguard:['none','rotate(-19deg)','rotate(16deg) translateX(24%)','rotate(-5deg)','none'],
 swift:['none','translate(-13%,-5%)','translate(95%,-32%) rotate(12deg)','translate(139%,3%)','none']
};
const seals=[
 // Folded pages, staff spark, and shield crest: identity cues, not bonus mechanics.
 'M12 9Q8 6 3 7v10q5-1 9 2 4-3 9-2V7q-5-1-9 2v10M6 10l3 1m-3 2 3 1m6-3 3-1m-3 4 3-1',
 'm5 21 9-11m2-8 1.6 3.4L21 7l-3.4 1.6L16 12l-1.6-3.4L11 7l3.4-1.6L16 2ZM7 5v4m-2-2h4',
 'M12 3 4 6v5c0 5 4 8 8 10 4-2 8-5 8-10V6l-8-3Zm0 4v8m-3-4h6'
];
function place(field,id=active){
 field.insertAdjacentHTML('beforeend','<div class="heroRig">'+model(id)+'</div>');
 if(!field.classList.contains('ccq-field'))return; // The existing rig still drives the skill rehearsal.
 const rig=field.lastElementChild;
 rig.dataset.job=id;
 rig.insertAdjacentHTML('beforeend',`<div class="heroPortrait" hidden aria-hidden="true">
  <div class="heroPortrait-art"><img alt="" draggable="false" width="1024" height="1536"></div>
  <span class="heroPortrait-seal"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round"><path d="${seals[id]}"/></svg></span>
  <span class="heroPortrait-sigil"></span>
 </div>`);
 const art=rig.querySelector('img');
 const ready=()=>{if(art.naturalWidth)rig.classList.add('heroRig-featured')};
 art.addEventListener('load',ready,{once:true});
 art.src=`art/job${id}.webp`;
 if(art.complete)ready();
}
function perform(field,card,action){
 if(!field||!action)return;
 const actor=field.querySelector('.heroRig');
 if(!actor)return;
 const reduced=reducedMotion.matches;
 const play=(el,transform,duration=700,delay=0)=>{if(!reduced)el.animate(transform.map(transform=>({transform})),{duration,delay,easing:'ease-in-out'})};
 if(action==='return'||action==='miss'){
  play(actor,['none','translateX(-12%) rotate(-10deg)','none'],360,100);return;
 }
 if(!['hit','spell'].includes(action))return;
 const path=Object.hasOwn(poses,card?.path)?card.path:action==='spell'?'insight':'assault';
 const element=Object.hasOwn(fx,card?.element)?card.element:'boost';
 actor.dataset.path=path;actor.dataset.element=element;
 if(reduced)return;
 play(actor,poses[path]);
 const angle={assault:42,guard:-24,insight:-91,support:-65,vanguard:72,swift:53}[path];
 play(actor.querySelector('.castArm'),['none','rotate('+(-angle)+'deg)','rotate('+angle+'deg)','none'],580);
 play(actor.querySelector('.cape'),['none','rotate(23deg)','rotate(-16deg)','none']);
 play(actor.querySelector('.legs'),['none','rotate(-18deg)','rotate(12deg)','none']);
 const [color,shape]=fx[element];
 const trail={assault:'M94 110Q200 155 345 68',guard:'M117 42Q174 91 120 155',insight:'M60 47Q221 -34 335 92',support:'M56 130Q29 69 85 45T138 129Q89 167 56 130',vanguard:'M81 126L211 50 186 87 345 74',swift:'M45 118Q176 0 328 122'}[path];
 const particles=Array.from({length:10},(_,i)=>`<path transform="rotate(${i*36})" d="M-2 -24L0 -${42+i%3*13} 3 -24Z"/>`).join('');
 field.insertAdjacentHTML('beforeend',`<svg class="spellFX" viewBox="0 0 450 180" preserveAspectRatio="none" style="color:${color}"><path class="trail" d="${trail}" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" pathLength="1"/><g transform="translate(333 96)" fill="currentColor" stroke="white" stroke-width="1.5"><g class="impact">${shape}</g><g class="chips">${particles}</g></g></svg>`);
 const layer=field.lastElementChild;
 const motion={strike:'translateY(27px) scale(.3)',guard:'translateY(58px) scaleY(.05)',boost:'rotate(-90deg) scale(.1)',link:'translateY(-65px) scaleY(.1)',drain:'translateX(-60px) rotate(-80deg)',frost:'rotate(65deg) scale(.1)',haste:'translateX(-90px) scaleX(.4)'}[element];
 layer.querySelector('.impact').animate([{opacity:0,transform:motion},{opacity:1,transform:'scale(1.07)',offset:.45},{opacity:0,transform:'translateY(-13px) scale(.85)'}],{duration:500,delay:195,fill:'both'});
 setTimeout(()=>layer.remove(),850);
}
window.Heroes={stats,place,perform,model,jobs,load};
})();
