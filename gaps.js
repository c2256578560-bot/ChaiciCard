// Independent of inventory and the collectible phrase catalogue.
// Stable IDs persist in the notebook. Both contexts use the same choices.
globalThis.Gaps=(()=>{
  const rows=`
p01|Success depends ___ teamwork.|Prices depend ___ demand.|on of at into|depend on 表示取决于。
p02|Please pay attention ___ the signs.|Pay close attention ___ your spelling.|to for by of|pay attention to 后接名词或动名词。
p03|We look forward ___ seeing you.|I look forward ___ meeting the team.|to for on by|look forward to 中的 to 是介词。
p04|She is good ___ solving puzzles.|He is good ___ reading maps.|at to of from|be good at 表示擅长某事。
p05|I am interested ___ music.|They are interested ___ coding.|in for to of|表示对某事感兴趣用 be interested in。
p06|We ran out ___ paper.|The bus ran out ___ fuel.|of for by to|run out of 后接耗尽的东西。
p07|We took part ___ a race.|I took part ___ the debate.|in at for of|参加活动用 take part in。
p08|He is afraid ___ heights.|She is afraid ___ flying.|of by to on|afraid 后接名词或动名词时用 of。
p09|This bag belongs ___ Mei.|These keys belong ___ our coach.|to at on of|belong to 表示归属。
p10|How do you deal ___ stress?|We must deal ___ the delay.|with of for from|deal with 表示处理。
p11|She succeeded ___ finding a room.|They succeeded ___ cutting costs.|in to of from|succeed in 后接动名词。
p12|You can rely ___ our team.|We rely ___ solar power.|on of into by|rely on 表示依靠。
p13|We should focus ___ safety.|The talk focused ___ sleep.|on to of by|focus on 后接关注的对象。
p14|He apologized ___ being late.|She apologized ___ losing my keys.|for at with of|apologize for 后接道歉的原因。
p15|The team consists ___ ten students.|The kit consists ___ three parts.|of at for on|consist of 引出组成部分。
p16|She insisted ___ walking home.|He insisted ___ paying the bill.|on to of from|insist on 后接动名词。
p17|We are proud ___ our school.|I am proud ___ your work.|of to by on|be proud of 表示以……为荣。
p18|They prevented us ___ entering.|Snow prevented us ___ leaving.|from to for by|prevent sb from doing 表示阻止某人做某事。
p19|I prefer tea ___ coffee.|We prefer walking ___ driving.|to than of by|prefer A to B 表示更喜欢 A。
p20|We made use ___ old maps.|She made good use ___ her time.|of at in by|make use of 表示利用。
r01|The book, ___ I bought yesterday, is out of print.|My bike, ___ I bought in May, is red.|which that who where|逗号后的非限制性定语从句指物且缺宾语，用 which。
r02|The nurse ___ helped me was kind.|The boy ___ won the race smiled.|who whom whose where|先行词指人，从句缺主语，用 who。
r03|The girl ___ bag was lost called us.|The poet ___ work we read lives nearby.|whose whom who which|名词前缺表示所属关系的限定词，用 whose。
r04|This is the café ___ we first met.|That is the town ___ I grew up.|where which what whose|从句结构完整，先行词表示地点，用 where 作状语。
r05|I remember the day ___ we met.|I recall the year ___ it happened.|when which who whose|从句需要时间状语，用 when。
r06|The chair on ___ I sat was wet.|The pen with ___ I wrote was blue.|which that what where|介词后指物的关系代词用 which。
r07|The singer to ___ I spoke was shy.|The guide with ___ we traveled was patient.|whom who that whose|前置介词后指人，用宾格 whom。
r08|Li, ___ teaches art, is here.|Eva, ___ lives upstairs, called me.|who that which whom|非限制性定语从句中指人作主语用 who。
r09|The reason ___ she left is unclear.|Tell me the reason ___ the bus stopped.|why what who whose|先行词为 reason 且从句缺原因状语，用 why。
r10|The bridge ___ crosses the river is new.|The clock ___ hangs there is broken.|which where when what|从句缺主语，先行词指物，用 which。
a01|___ it was raining, we still went out.|___ he was tired, he still finished first.|Although Despite During Unless|前后构成让步关系，Although 后接完整分句。
a02|We stayed home ___ the road was flooded.|The match stopped ___ lightning struck the field.|because because of despite during|说明原因且后接完整分句，用 because。
a03|Wait here ___ I return.|Keep stirring ___ the sugar dissolves.|until during despite by|表示动作持续到某一时刻，用 until 引导时间从句。
a04|You cannot enter ___ you have a pass.|The plant will die ___ you water it.|unless despite during without|unless 表示除非，引出必要条件。
a05|It was so dark ___ I could barely see.|She spoke so softly ___ nobody heard her.|that as than what|so 加形容词或副词再接 that 引出结果。
o01|I wonder ___ or not it will rain.|Please check ___ or not the door is locked.|whether if what that|直接与 or not 连用时用 whether。
o02|Do you know ___?|Can you tell me ___?|where he lives/where does he live/where lives he/where is he live|宾语从句用陈述语序，主语 he 在 lives 前。
o03|Please tell me ___ you bought at the fair.|Show me ___ you made in class.|what that where when|从句缺物作宾语，用 what 表示具体事物。
o04|Do you know ___ much this costs?|Tell me ___ much time we have.|how what that which|询问数量或价格，用 how much。
o05|I wonder ___ of these two keys fits.|Tell me ___ of the two trains is faster.|which what that how|在限定的两个选项中选择，用 which of。
`.trim().split('\n').map(line=>{
    const [id,text,retry,choices,why]=line.split('|');
    const options=choices.split(choices.includes('/')?'/':' ');
    const type=id[0],category={p:'词组搭配',r:'定语从句',a:'状语从句',o:'宾语从句'}[type];
    return {id,type,category,text,retry,options,answer:options[0],why};
  });
  function present(row,n,retry=false){
    const options=row.options.slice();
    for(let i=3;i>0;i--){
      n=(Math.imul(n,1664525)+1013904223)>>>0;
      const j=Math.floor(n/4294967296*(i+1));
      [options[i],options[j]]=[options[j],options[i]];
    }
    return {...row,options,text:retry?row.retry:row.text};
  }
  function get(s){
    if(!s?.tower||s.phase!=='turn'||!s.enemy.intent.damage)return;
    const slot=s.stage+'-'+s.turn;
    if(s.breakResult?.slot===slot)return;
    const {elite,boss}=s.enemy;
    if(!elite&&!boss&&s.stage%3===0)return;
    if((s.turn-1)%3!==0)return;
    const pool=rows.filter(q=>boss?'ao'.includes(q.type):q.type===(elite?'r':'p'));
    const seed=(s.runSeed??s.gapSeed??s._seed??0)>>>0;
    return {...present(pool[(seed+s.stage+Math.floor(s.turn/3))%pool.length],seed+s.turn*71+s.stage),slot};
  }
  return {rows,get,present};
})();

// Charge only on a submitted battle answer. Closing the preview is free.
globalThis.openGap=(q,caption,submit)=>{
  const dialog=document.createElement('dialog');
  dialog.className='gap-dialog';
  const add=(tag,label,parent=dialog)=>{
    const el=document.createElement(tag);
    el.textContent=label;parent.append(el);return el;
  };
  add('strong',caption);
  add('small',q.category);
  add('p',q.text);
  const grid=add('div',''), result=add('p','');
  result.setAttribute('role','status');
  const close=add('button',q.slot?'暂不拆招 · 不耗能量':'返回错词本');
  close.onclick=()=>dialog.close();
  q.options.forEach((option,i)=>{
    const button=add('button',option,grid);
    button.onclick=()=>{
      const ok=option===q.answer;
      if(!submit(i,ok)){result.textContent='未保存，请返回重试。';return;}
      for(const b of grid.children){b.disabled=true;b.classList.toggle('right',b.textContent===q.answer);}
      const msg=q.slot?(ok?'已打断':'未打断，回合末照常结算'):(ok?'已掌握':'再试一次');
      result.textContent=msg+' · '+q.answer+'。'+q.why;
      close.textContent='继续';close.focus();
    };
  });
  dialog.onclose=()=>dialog.remove();
  document.body.append(dialog);dialog.showModal();
};
