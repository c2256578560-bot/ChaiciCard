/* 拆词 · 造句奥义. A small closed English grammar, not an open-ended grammar
 * checker. The battle owns the deck and the charge; the player supplies only
 * token text. No online service, eval, generated vocabulary or HTML strings. */
(function (host, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else host.ChaiciTowerSentence = api;
})(typeof globalThis === 'undefined' ? this : globalThis, function () {
  'use strict';
  const set = text => new Set(text.split(' '));
  const helpers = 'I we it the am is are can like study know word and because'.split(' ');
  const free = set(helpers.join(' ').toLowerCase());
  const limit = 15;
  const proper = set('i english chinese american british john london england australia america uk');
  const subjects = set('i we you they it he she');
  const objects = set('it me you us them him her');
  const modifiers = set('often always sometimes usually regularly never already also still really just');
  const manner = set('well quickly carefully easily hard together today online daily regularly often here now outside again early late soon slowly');
  const linking = set('and because but while');
  const modals = set('can could will would should must may might');
  const plural = set('people children men women police staff');
  const singularS = set('news business success process progress stress access class loss analysis science gas status focus fitness awareness');
  const mass = set('air water money research work life health food time stress support power care education science knowledge fruit exercise practice training technology english chinese reading writing learning listening teaching understanding thinking travel growth damage information society safety energy history communication development advice data music sleep weather nature art meat labor culture behavior security language freedom progress intelligence light space engineering confidence evidence cash love fun medicine fish paper coffee pollution shopping');
  const degree = set('very really quite extremely');
  // Only accept verb frames with the required complements. Never assume an -s
  // or -ed form is a legal infinitive merely because its dictionary says v.
  const alone = set('study read learn write work live run think walk sleep travel pay listen eat drive move wait stay come go exercise happen begin start end play talk practice try stop change increase grow fall rise improve answer speak meet rest care help share continue succeed appear return fail understand worry agree leave shop focus search interact fight struggle save cook sing dance');
  const direct = set('study read learn write know like love enjoy need want answer find see use make have choose help eat get give take do understand prefer teach change improve create keep build buy solve play save meet share visit show support practice remember forget check protect hold send name develop prevent include avoid improve carry follow trust lose continue pay watch tell open close hear start finish measure study make spend accept promote bring prepare gain consider explain report face identify reduce raise add design value cover explore collect require offer mark select list produce cut recognize attack discuss see draw learn');
  const third = new Map('reads:read learns:learn studies:study makes:make knows:know needs:need means:mean comes:come says:say gets:get wants:want goes:go takes:take helps:help works:work likes:like loves:love allows:allow requires:require offers:offer brings:bring shows:show causes:cause gives:give provides:provide finds:find creates:create does:do has:have lives:live'.split(' ').map(pair=>pair.split(':')));
  const continuous = new Map('reading:read writing:write studying:study learning:learn working:work living:live running:run walking:walk doing:do going:go giving:give thinking:think teaching:teach eating:eat playing:play listening:listen making:make sharing:share getting:get growing:grow changing:change developing:develop helping:help'.split(' ').map(pair=>pair.split(':')));
  const noPred = set('other own main former next same whole very many some no every each this those such more less most least few fewer little another only major corresponding particular various non much based able ready due according else last certain middle more past worth united single entire growing any several given following');
  const noNoun = set('i we it the can may no yes while good being best first much them well making next contrast york now');
  const forcedNoun = set('books book science english people study language water school game games music cat dog cats dogs fish food fruit apple apples stars story friends teacher students word words time world light work');
  const forcedAdj = set('good happy healthy great easy important new beautiful red small big useful strong interesting difficult safe kind young old busy');
  function normalize(raw) {
    if (typeof raw !== 'string' || raw.length > 48) return '';
    const w = raw.trim().normalize('NFC').toLowerCase();
    return /^\p{L}+(?:[-'’]\p{L}+)*$/u.test(w) ? w : '';
  }
  function display(w, start = false) {
    if (w === 'uk') return 'UK';
    return start || proper.has(w) ? w[0].toUpperCase()+w.slice(1) : w;
  }
  function lexicon(options) {
    const entries = Array.isArray(options?.entries) ? options.entries : [];
    const owned = new Map();
    for (const e of entries) {
      const phrase=globalThis.PhraseMap?.get(e?.key);
      const w = phrase?.word || normalize(e?.word);
      if (!w || owned.has(w)) continue;
      const en = !e.deck || e.deck === 'cet4' || e.deck === 'cet6' || e.deck === 'en';
      const gloss = String(e.meaning || e.definition || '').replace(/[（(][^）)]*[）)]/g,'');
      const tags = new Set((gloss.match(/\b(?:n|adj|adv|vi|vt|v)\./g) || []).map(p=>p.slice(0,-1)));
      if (Array.isArray(e.pos)) e.pos.forEach(x=>tags.add(x));
      else if (typeof e.pos === 'string') tags.add(e.pos.replace(/\.$/,''));
      owned.set(w, {word:w, key:e.key, en, tags, phrase});
    }
    return owned;
  }
  const isNoun = (w, dict) => dict.get(w)?.en && !noNoun.has(w) &&
    (dict.get(w).tags.has('n') || forcedNoun.has(w));
  const isAdj = (w, dict) => dict.get(w)?.en && (dict.get(w).tags.has('adj') || forcedAdj.has(w));
  const isPlural = w => plural.has(w) || (/s$/.test(w) && !/ss$/.test(w) && !singularS.has(w));
  const bare = w => isPlural(w) || mass.has(w) || proper.has(w);
  const bad = reason => ({ok:false, damage:0, label:'尚未成句', sentence:'', reason});
  const clauseError = '试试「主语 + 动词 + 宾语」或「主语 + be + 形容词」，也可照着示例拼。';

  // Read one noun phrase. Bare singular count nouns require an article; the
  // subject's number controls the finite verb. A modifier is not a noun.
  function nounPhrase(t, start, dict, subject) {
    let i = start;
    const first = t[i];
    if ((subject ? subjects : objects).has(first)) {
      return {end:i+1, number:first === 'i' ? 'i' : ['it','he','she'].includes(first) ? 'one' : 'many',
        words:[], extra:0};
    }
    const article = ['the','a','an','my','your','our','their','his','her'].includes(first) ? t[i++] : '';
    const adjective = isAdj(t[i],dict) && isNoun(t[i+1],dict) ? t[i++] : '';
    const w = t[i];
    if (!isNoun(w,dict) || !article && !bare(w)) return null;
    if (['a','an'].includes(article) && (isPlural(w) || mass.has(w) ||
        (article === 'an') !== /^(?:hour|[aeio]|u(?!ni|se|su))/i.test(adjective || w))) return null;
    return {end:i+1,number:isPlural(w)?'many':'one', words:[adjective,w].filter(Boolean),extra:adjective ? 2 : 0};
  }

  function parseClause(t, dict) {
    const subject = nounPhrase(t,0,dict,true);
    if (!subject || subject.end === t.length) return {reason:clauseError};
    const words = [...subject.words];
    let i=subject.end, extra=subject.extra;
    const number = subject.number;
    const verb = t[i];
    const linkingVerb = ['is','am','are'].includes(verb);
    const modal = modals.has(verb);
    if (linkingVerb) {
      const expected = {i:'am',one:'is',many:'are'}[number];
      if (verb !== expected) return {reason:'注意主谓一致：这里用 '+expected+'。'};
      i++;
      if (t[i] === 'not') { words.push(t[i++]); extra++; }
      if (!continuous.has(t[i])) {
        if (degree.has(t[i])) {
          if (!isAdj(t[i+1],dict)) return {reason:'程度副词后试试形容词，例如 very good。'};
          words.push(t[i++]); extra++;
        }
        if (i+1 === t.length && isAdj(t[i],dict) && !noPred.has(t[i])) {
          words.push(t[i]);
          return {words,extra};
        }
        const predicate=nounPhrase(t,i,dict,false);
        if (!predicate || predicate.end !== t.length || !predicate.words.length ||
            (number === 'many') !== (predicate.number === 'many')) return {reason:'be 后试试形容词，或与主语单复数一致的名词短语。'};
        return {words:[...words,...predicate.words],extra:extra+predicate.extra};
      }
      extra += 2;
    } else {
      if (modal) { i++; extra += 2; }
      if (modifiers.has(t[i])) { words.push(t[i++]); extra++; }
    }
    const form=t[i++];
    const base=linkingVerb ? continuous.get(form) : third.get(form) || form;
    if (!base || !alone.has(base) && !direct.has(base)) return {reason:clauseError};
    if (!linkingVerb && third.has(form) !== (!modal && number === 'one')) {
      return {reason:modal ? '情态动词后用动词原形。' : '检查主语和动词是否一致，或试试 can + 动词原形。'};
    }
    words.push(form);
    const object=nounPhrase(t,i,dict,false);
    if (object && direct.has(base)) {
      i=object.end;
      words.push(...object.words);
      extra+=object.extra;
    } else if (!alone.has(base)) return {reason:'这个动词需要宾语，试着接一个名词或 it。'};
    if (manner.has(t[i])) { words.push(t[i++]); extra++; }
    return i === t.length ? {words,extra} : {reason:clauseError};
  }

  function assess(tokens, dict) {
    if (!Array.isArray(tokens) || tokens.length < 2 || tokens.length > limit) return bad('请用 2 到 15 个词组成一句话。');
    const phrases=tokens.map(w=>dict.get(w)?.phrase).filter(Boolean);
    if(phrases.length){
      const p=phrases[0], [start,end]=p.parts;
      const expected=[start,p.word,end].filter(Boolean);
      if(phrases.length!==1 || expected.length!==tokens.length || expected.some((v,i)=>v!==tokens[i]))
        return bad('把整张词组放在配套的句首和句尾之间，只用一次。');
      return {ok:true,damage:8+expected.length+2,label:'搭配奥义',sentence:p.study[2],reason:''};
    }
    const t=Array.from(tokens,(w,i)=>normalize(i===tokens.length-1 && typeof w==='string' ? w.trim().replace(/[.。]$/,'') : w));
    if (t.some(w=>!w || !(free.has(w) || dict.has(w)))) return bad('只可使用本层抽到的词卡和辅助词。');
    // Every possible pack has a playable low-power incantation, even a deck
    // of articles or Japanese nouns. Quotation is explicit and never treated
    // as a free English noun or as a second clause.
    if (t.slice(0,4).join(' ')==='i know the word' && dict.has(t[4])) {
      const quote='I know the word “'+display(t[4])+'”';
      if (t.length===5) return {ok:true, damage:10, label:'引词式', sentence:quote+'.', reason:''};
      if (t.length===9 && t.slice(5,8).join(' ')==='and the word' && dict.has(t[8]) && t[8]!==t[4]) {
        return {ok:true, damage:14, label:'双引式', sentence:quote+' and the word “'+display(t[8])+'”.', reason:''};
      }
    }
    if (t.some(w=>!free.has(w) && !dict.get(w)?.en)) return bad('非英语卡可用 I know the word 加词卡来引用。');
    const split=t.findIndex(w=>linking.has(w));
    if (split===0 || split===t.length-1 || split>0 && t.slice(split+1).some(w=>linking.has(w))) {
      return bad('连接词两边各需要一个完整分句。');
    }
    const clauses=split<0 ? [t] : [t.slice(0,split),t.slice(split+1)];
    const spent = new Set();
    let extra=0;
    for (const part of clauses) {
      const c=parseClause(part,dict);
      if (c.reason) return bad(c.reason);
      const owned=c.words.filter(w=>dict.get(w)?.en);
      if (!owned.length) return bad('每个分句都要用到你的一张实词卡。');
      if (owned.some(w=>spent.has(w))) return bad('换张实词卡再接下一句，重复的词卡不能叠加伤害。');
      for (const w of owned) {
        if (spent.has(w)) return bad('同一张实词卡不能重复使用。');
        spent.add(w);
      }
      extra+=c.extra;
    }
    const connector = split<0 ? 0 : ['because','while'].includes(t[split]) ? 7 : 4;
    const damage=Math.min(32,8+t.length+2*spent.size+extra+connector);
    const sentence=t.map((w,i)=>display(w,i===0)).join(' ')+'.';
    if (sentence.length>185) return bad('句子太长，请减少词数。');
    return {ok:true, damage, label:connector===7 ? '复句奥义' : connector ? '并列奥义' : extra ? '增幅奥义' : '基础奥义', sentence, reason:''};
  }

  const pairs=[
    'read books','learn english','study science','read the book','read the story','answer the questions',
    'write the report','play games','play the game','learn the words','study english','study history','read the passage',
    'use the computer','study the data','write the letter','study the language','eat fruit','eat vegetables','like music','like sports'
  ];
  const starters=['i can read books because i like science','i can read books and i can learn english',
    'we learn english because it is useful','i can read books because i am happy',
    'i like the book because it is interesting','we study science because it is important',
    'i can read books because i know english','i can learn english because i like it'];
  // Keep the mobile bank compact while prioritising cards just played and
  // playable pairs. Examples are passed through exactly the same validator.
  function bank(options) {
    const all=lexicon(options), dict=new Map();
    const add=w=>{if (all.has(w) && dict.size<15) dict.set(w,all.get(w));};
    const ordered=Array.isArray(options?.correctKeys) ? [...new Set(options.correctKeys.slice(-16).reverse())] : [];
    const byKey=new Map(Array.from(all,([word,c])=>[c.key,word]));
    ordered.slice(0,4).forEach(k=>add(byKey.get(k)));
    for (const pair of pairs) {
      const t=pair.split(' ');
      if (t.every(w=>free.has(w)||all.has(w))) t.forEach(add);
    }
    for (const w of all.keys()) add(w);
    const words = [...dict.keys()].map(w=>display(w));
    const result={available:!!words.length,words,helpers:helpers.filter(w=>!words.includes(w)),examples:[]};
    if (!words.length) return result;
    for(const {phrase:p} of dict.values())if(p){
      const [start,end]=p.parts;
      const tokens=[start,p.word,end].filter(Boolean);
      for(const part of [start,end])if(part && !result.helpers.includes(part) && !words.includes(part))result.helpers.push(part);
      if(result.examples.length<2)result.examples.push({...assess(tokens,all),tokens});
    }
    const candidates=[];
    function example(line) {
      const t=line.split(' ');
      if (t.some(w=>!dict.has(w) && !free.has(w))) return;
      const evaluation=assess(t,all);
      if (evaluation.ok && !candidates.some(c=>c.sentence===evaluation.sentence)) {
        candidates.push({...evaluation,tokens:t.map(w=>display(w))});
      }
    }
    for (const p of pairs) {
      example('i '+p);
      if (!p.startsWith('like ')) example('i can '+p);
    }
    for (const w of dict.keys()) {
      if (alone.has(w)) { example('i '+w);example('we can '+w); }
      if (isAdj(w,dict) && !noPred.has(w)) {
        example((/^(?:happy|healthy|busy|interested|young|confident|active|strong|willing|responsible|friendly)$/.test(w) ? 'i am ' : 'it is ')+w);
      }
      if (isNoun(w,dict)) example('i '+(w==='study' ? 'know ' : 'study ')+(bare(w)?'':'the ')+w);
      if (modifiers.has(w)) example('we '+w+' study');
      if (manner.has(w)) example('i study '+w);
    }
    for (const p of starters) example(p);
    // Avoid mechanically joining two unrelated hints. Suggest only a
    // pre-vetted connective pattern; the parser permits the player's own.
    for (const adj of ['interesting','important','useful','easy','difficult']) {
      if (!dict.has(adj)) continue;
      for (const w of ['science','history','language','english','technology','art']) {
        if (dict.has(w)) example('i study '+w+' because it is '+adj);
      }
    }
    const first=candidates[0];
    if (first) {
      result.examples.push(first);
      const second=candidates.find(c=>c.damage>first.damage && c.tokens.length<=6);
      if (second) result.examples.push(second);
      const best=candidates.filter(c=>c.tokens.length>6).sort((a,b)=>b.damage-a.damage)[0];
      if (best) result.examples.push(best);
    }
    const single=words.filter(w=>!w.includes(' '));
    if(!single.length)return result;
    example('i know the word '+single[0].toLowerCase());
    result.examples.push(candidates[candidates.length-1]);
    if (result.examples.length<3 && single.length>=2) {
      example('i know the word '+single[0].toLowerCase()+' and the word '+single[1].toLowerCase());
      result.examples.push(candidates[candidates.length-1]);
    }
    return result;
  }
  return Object.freeze({evaluate:(tokens,options)=>assess(tokens,lexicon(options)),bank});
});
