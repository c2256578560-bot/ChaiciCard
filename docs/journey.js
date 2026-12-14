(()=>{
 const main=['battle','home','study','personal'];
 const groups=[['hero','awards'],['album','market'],['wrong','goal'],[]];
 const icons=['M3 21h18M6 21V11l6-8 6 8v10M4 11h16M10 21v-5h4v5','M5 3h14v18H5zM5 7h14M12 10l3 4-3 4-3-4z','M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14','M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21v-1a8 6 0 0 1 16 0v1Z'];
 main.forEach((id,i)=>{
  const b=$(id+'Nav');$('dock').append(b);
  b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+icons[i]+'"/></svg>'+['单词塔','抽卡','学习','个人'][i];
 });
 function sync(){
  const v=document.body.dataset.view;
  const i=['battle','awards'].includes(v)?0:v==='study'?2:v==='personal'?3:1;
  main.forEach((name,n)=>{
   $(name+'Nav').classList.toggle('here',i===n);
   for(const x of groups[n])$(x+'Nav').hidden=i!==n;
  });
  $('dock').inert=opening||document.body.classList.contains('dealing');
  $('heroNav').textContent=Heroes.stats().name+' · 试招';
 }
 new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['data-view','class']});sync();
 $('wrongNav').onclick=()=>ChaiciTowerStudy.openWrong();
 $('goalNav').onclick=()=>{const edit=$('study').querySelector('details.ts-edit');edit.open=true;$('newGoal').focus();edit.scrollIntoView({block:'center'})};
 const dialog=$('careers');
 let selected=0,path='assault',element='strike';
 const options=(arr,id)=>arr.map(e=>'<option value="'+e.id+'" '+(e.id===id?'selected':'')+'>'+e.name+'</option>').join('');
 function render(){
  const j=Heroes.jobs[selected],st=Heroes.stats(selected);
  $('jobBody').innerHTML=`
   <div class="demo"><div class="demoStar">✧</div><span>${j[1]}</span></div>
   <div class="try"><select aria-label="战斗类型" id="showPath">${options(ChaiciBattleCore.paths,path)}</select><select aria-label="元素" id="showElement">${options(ChaiciBattleCore.elements,element)}</select><button id="tryAction">试招</button><button id="demoSpell">奥义</button></div>
   <h3>${st.name}　Lv.${st.level}</h3>
   <p>${j[2]}</p>
   ${st.tasks.map(([n,step,unit])=>`<div class="meter"><progress value="${n}" max="${step*st.level}"></progress><span>${st.level===10?'已满级':n+' / '+step*st.level+ ' '+unit}</span></div>`).join('')}
   <p class="perk">${j[3]} +${st.power}</p>
   <small>本局职业已锁定。试招不会消耗道具或改变进度。</small>
   <button class="primary" id="chooseJob">返回</button>`;
  const demo=dialog.querySelector('.demo');Heroes.place(demo,selected);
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
  $('chooseJob').onclick=()=>dialog.close();
 }
 $('heroNav').onclick=()=>{selected=Heroes.stats().id;render();dialog.showModal()};
 $('closeJobs').onclick=()=>dialog.close();
 window.addEventListener('storage',()=>{Heroes.load();sync()});
})();
