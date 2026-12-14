(() => {
 'use strict';
 const FIELD = 'chaici-study-club-v1', LISTS = ['cet4-packs-collection-v1','cet4-packs-learned-v1'];
 const FLAGS = ['chaici-adventure','chaici-quiet','chaici-intro-pv-v1','chaici-intro-v1','chaici-active-hero-v1','cet4-pack-muted'];
 const keys = new Set([FIELD,...LISTS,...FLAGS]);
 const supported = key => keys.has(key) || /^chaici-art-v1:[\p{L}\p{N}/ _'’-]{1,80}$/u.test(key);
 const byId = id => document.getElementById(id);
 const status = byId('status'), restore = byId('restore'), file = byId('file');
 const load = () => Object.fromEntries(Object.keys(localStorage).filter(supported).map(k=>[k,localStorage.getItem(k)]));
 const looksReal = data => FIELD in data || LISTS.some(k=>k in data);
 const describe = () => { byId('current').textContent=looksReal(load())?'检测到当前网址的游戏记录。':'当前网址没有可导出的进度。'; };
 let pending;
 function safe(value, depth=0){
   if(depth>25)throw Error('存档嵌套过深');
   if(value===null || ['boolean','number'].includes(typeof value))return;
   if(typeof value==='string'){if(value.length>24000 || /[<>]/.test(value))throw Error('存档含无效内容'); return;}
   if(typeof value!=='object')throw Error('存档内容不正确');
   for(const k of Object.keys(value)){
     if(['__proto__','constructor','prototype'].includes(k)||/[<>]/.test(k))throw Error('存档包含不支持的字段');
     safe(value[k],depth+1);
   }
 }
 function parse(snapshot){
   if(snapshot?.format!=='lexoria-local-save' || snapshot.version!==1 || !snapshot.storage || Array.isArray(snapshot.storage))throw Error('不是词界回响的存档文件');
   const entries = Object.entries(snapshot.storage);
   if(!looksReal(snapshot.storage) || entries.length>3300)throw Error('文件没有可导入的进度');
   for(const [k,v] of entries){
     if(!supported(k)||typeof v!=='string')throw Error('存档字段不正确');
     if(k===FIELD || LISTS.includes(k)){
       const record=JSON.parse(v);safe(record);
       if(k===FIELD && (!record || typeof record!=='object' || Array.isArray(record)))throw Error('个人档案格式错误');
       if(LISTS.includes(k) && (!Array.isArray(record)||!record.every(e=>typeof e==='string')))throw Error('词卡记录格式错误');
     } else if(!/^(?:[0-9]{1,20}|true|false|skip)$/.test(v))throw Error('存档设置格式错误');
   }
   return Object.fromEntries(entries);
 }
 byId('export').onclick = () => {
   try{
     const data=load(); if(!looksReal(data)){status.textContent='请用原来玩过的浏览器打开旧站再导出。';return;}
     const payload=JSON.stringify({format:'lexoria-local-save',version:1,exportedAt:new Date().toISOString(),storage:data},null,2);
     const url=URL.createObjectURL(new Blob([payload],{type:'application/json'}));
     const a=document.createElement('a');a.href=url;a.download='Lexoria-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
     status.textContent='已生成存档文件，保存后到新网址导入。';
   }catch{status.textContent='无法读取存档，请检查浏览器是否允许保存数据。';}
 };
 file.onchange=async()=>{
   const chosen=file.files?.[0]; pending=null;restore.disabled=true;status.textContent='';
   if(!chosen)return;
   try{
     if(chosen.size>5*1024*1024)throw Error('存档文件太大');
     const data=parse(JSON.parse(await chosen.text()));
     if(file.files?.[0]!==chosen)return;
     pending=data;restore.disabled=false;status.textContent='存档校验通过。请确认是否覆盖当前进度。';
   }catch(e){if(file.files?.[0]===chosen)status.textContent='未导入：'+e.message;}
 };
 restore.onclick=()=>{
   if(!pending)return;
   let before;
   try{
     before=load();
     if(looksReal(before)&&!window.confirm('覆盖这个网址里的当前游戏进度？'))return;
     for(const k of Object.keys(before))localStorage.removeItem(k);
     for(const [k,v] of Object.entries(pending))localStorage.setItem(k,v);
     pending=null;file.value='';restore.disabled=true;describe();
     status.textContent='存档已导入。请打开游戏，选择继续冒险。';
   }catch{
     if(before)try{for(const k of Object.keys(load()))localStorage.removeItem(k);for(const [k,v] of Object.entries(before))localStorage.setItem(k,v);}catch{}
     status.textContent='未能保存，请检查浏览器存储空间，并保留导出的备份。';
   }
 };
 try{describe()}catch{status.textContent='当前浏览器禁止读取本机存档。';}
})();
