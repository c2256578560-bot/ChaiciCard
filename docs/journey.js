(()=>{
 const main=['battle','home','study'];
 const groups=[['hero','awards'],['album','market'],['wrong','goal']];
 const icons=['M3 21h18M6 21V11l6-8 6 8v10M4 11h16M10 21v-5h4v5','M5 3h14v18H5zM5 7h14M12 10l3 4-3 4-3-4z','M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14'];
 main.forEach((id,i)=>{
  const b=$(id+'Nav');$('dock').append(b);
  b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+icons[i]+'"/></svg>'+['单词塔','抽卡','学习'][i];
 });
 function sync(){
  const v=document.body.dataset.view;
  const i=['battle','awards'].includes(v)?0:v==='study'?2:1;
  main.forEach((name,n)=>{
   $(name+'Nav').classList.toggle('here',i===n);
   for(const x of groups[n])$(x+'Nav').hidden=i!==n;
  });
  $('dock').inert=opening||document.body.classList.contains('dealing');
  $('heroNav').textContent='职业 · '+Heroes.stats().name+' · Lv.'+Heroes.stats().level;
 }
 new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['data-view','class']});sync();
 $('wrongNav').onclick=()=>ChaiciTowerStudy.openWrong();
 $('goalNav').onclick=()=>{const edit=$('study').querySelector('details.ts-edit');edit.open=true;$('newGoal').focus();edit.scrollIntoView({block:'center'})};
 const dialog=$('careers');
 let selected=0,path='assault',element='strike';
 const options=(arr,id)=>arr.map(e=>'<option value="'+e.id+'" '+(e.id===id?'selected':'')+'>'+e.name+'</option>').join('');
 function render(){
  const j=Heroes.jobs[selected],st=Heroes.stats(selected),on=selected===Heroes.stats().id;
  $('jobBody').innerHTML=`
   <div class="jobTabs">${Heroes.jobs.map(([name],id)=>`<button data-class="${id}" aria-pressed="${id===selected}">${name}<small>Lv.${Heroes.stats(id).level}</small></button>`).join('')}</div>
   <div class="demo"><div class="demoStar">✧</div><span>${j[1]}</span></div>
   <div class="try"><select aria-label="战斗类型" id="showPath">${options(ChaiciBattleCore.paths,path)}</select><select aria-label="元素" id="showElement">${options(ChaiciBattleCore.elements,element)}</select><button id="tryAction">试招</button><button id="demoSpell">奥义</button></div>
   <h3>${st.name}　Lv.${st.level}</h3>
   <p>${j[2]}</p>
   ${st.tasks.map(([n,step,unit])=>`<div class="meter"><progress value="${n}" max="${step*st.level}"></progress><span>${st.level===10?'已满级':n+' / '+step*st.level+ ' '+unit}</span></div>`).join('')}
   <p class="perk">${j[3]} +${st.power||1}　${st.power?'':'Lv.2 解锁'}</p>
   <small>拼对即计入已学词，每个词只计一次。学习日按有拼对记录的日期累计。收藏按不同词卡计分。Lv.2 / 5 / 8 提升职业效果。</small>
   <button class="primary" id="chooseJob">${on?'已出战 · 返回':'切换为'+st.name}</button>`;
  const demo=dialog.querySelector('.demo');Heroes.place(demo,selected);
  dialog.querySelectorAll('[data-class]').forEach(b=>b.onclick=()=>{selected=+b.dataset.class;render()});
  function test(){
   demo.querySelector('.nova')?.remove();
   path=$('showPath').value;element=$('showElement').value;
   demo.querySelectorAll('.spellFX').forEach(n=>n.remove());
   demo.querySelectorAll('.heroRig, .heroRig *').forEach(n=>n.getAnimations().filter(a=>!a.animationName).forEach(a=>a.cancel()));
   Heroes.perform(demo,{path,element},'hit');
  }
  $('demoSpell').onclick=()=>{
   demo.querySelector('.spellFX')?.remove();
   window.spellShow(demo,'I read books and I learn English.',selected);
   tearSound.battle('spell');
  };
  $('showPath').onchange=$('showElement').onchange=$('tryAction').onclick=test;
  $('chooseJob').onclick=()=>{
   if(!on){
    try{Heroes.select(selected)}catch{toast('职业未保存，请检查浏览器存储');return}
    sync();if(!$('battle').hidden)battleUI.redraw();
   }
   dialog.close();
  };
 }
 $('heroNav').onclick=()=>{selected=Heroes.stats().id;render();dialog.showModal()};
 $('closeJobs').onclick=()=>dialog.close();
 window.addEventListener('storage',()=>{Heroes.load();sync()});
})();
