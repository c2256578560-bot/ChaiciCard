// Original miniature prints. Drawings are made locally: no stock assets, requests or tap tracking.
// Keyed to the complete deck; art variants never replace a word's study record.
const wordArt = (() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const pick = (a,n) => a[n % a.length];
  const hash = text => {
    let h = 2166136261;
    for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619);
    return h >>> 0;
  };
  const variants = new Map();
  const storage = key => 'chaici-art-v1:' + key;
  function version(key) {
    if (!variants.has(key)) {
      let v = 0;
      try { v = Number(localStorage.getItem(storage(key))); } catch {}
      variants.set(key, Number.isSafeInteger(v) && v >= 0 ? v : 0);
    }
    return variants.get(key);
  }

  // Each scene combines a primary symbol and a secondary prop from the example sentence.
  // The sets include inflections on purpose: the deck distinguishes these forms.
  const lexicon = Object.create(null);
  const wordsFor = (kind, list) => {
    for (const token of list.trim().split(/\s+/)) lexicon[token] = kind;
  };
  wordsFor('book','the passage section letter words read comprehension word reading list information paragraph passages paragraphs author reports published book considered terms knowledge story understanding history journal books text meaning paper answers authors stories');
  wordsFor('arrow','to of in it for on be from at there so up out directions into over line before found get going followed find become getting recent last however back off down come go example right keep ago under lead away comes taken coming across next got against took came point within behind move takes led continue left thus follow along approach ahead hit towards raise brought gets front forward goes fall ultimately side toward eventually closed direction leads gone placed');
  wordsFor('tag','a is are that as this an based other been these was were those being type');
  wordsFor('link','and with by among');
  wordsFor('mask','you they i we each like he us feel themselves public she her him face happy okay suffer hi confident facing fine pretty strange');
  wordsFor('stop','not no too without never avoid lack nothing non decline fail');
  wordsFor('loop','have has part had change means doing tend makes living bring order turn changing happen develop changed changes deal matter seems becoming developing habit event remain influence habits adapt consequences remains behaviors became replace improving turned turns happened act setting again manage kept promote shift condition return becomes former');
  wordsFor('people','their people your who them his students its our own my human person participants young children self family age someone kids me parents personal men team adults child women group groups everyone members per individuals humans yourself anyone ourselves gender consumers mother older owner woman leaders employee teams population john boys peers male');
  wordsFor('plus','more all many also same one another things lot every anything almost thing nearly helps various half include variety mostly everything full further ones fewer biggest whatever added add fully larger advantage additional gain multiple');
  wordsFor('compass','can what but or may how if should only choices choose choice please decide could contains where might whether suppose possible care course instead let either allow decision else determine near quickly depends');
  wordsFor('bulb','will would ability suggests findings finding maybe seem successful suggest perhaps creating effective easily enable experiences opportunities definitely ensure prove proves skill concept chances enhance suggested developed guess believed');
  wordsFor('speech','questions answer why marked statement said say says question social conversation conversations believe asked ask yes tell told called oh message express communication talk asking saying name claim response english talking advice');
  wordsFor('stars','about do just some new even single any required good well different long better something very really likely great able easy simply sure certain big popular difficult especially simple ever longer quite quality main real positive potential clear probably usually generally strong particular easier chance exactly culture specific degree perfect sign normal famous regular critical assume complex significant twice enormous interesting extra general indeed shape subject am tried highly useful wonder status yeah unusual widespread appropriate chief emphasis extreme');
  wordsFor('balance','than such between according actually similar fact large small rather whole huge traditional effect bit compared case despite although cases causes affect importance short conditions caused difference differences completely policy reasons situations types situation decisions limited option agree affected size kinds heavy contrast vary overall largely slightly aspects impacts apart largest measures sort causing clearly regardless');
  wordsFor('clock','when time once minutes now after while often then still since yet during always already past early later daily sometimes hours soon previous until earlier currently hour late recently regularly constantly latest immediately');
  wordsFor('pencil','does sheet mark write statements writing identified blank blanks unfinished did marking done essay term stick written designed opinions prepare produce forms teach design named notes');
  wordsFor('chain','through both others together friends involved share effects relationships related connections keeping connection link associate');
  wordsFor('graph','most less studies number greater few higher increase several reduce result level impact increasing including data results low amount reported growth factors increased rate economic major increasingly majority strategies total range rates scale hundreds reduced reducing trend numbers');
  wordsFor('brain','which think know experience understand problems though thinking attention consider thought mean sense reason known remember mental experts mind reality brain aware itself believes realize decided expectations brains confidence head awareness attitudes belief matters concluded explained forget intelligence anxiety');
  wordsFor('trophy','best success encourage top achievements talent');
  wordsFor('tool','use making item make made using used skills process put task set form technology practice language effort parts tasks options works model force methods created');
  wordsFor('connection','corresponding given attached derived cause provide offer relationship contribute interact associated organization particularly included allows sharing engage linked received rely enables provides providing interactions involves met brings');
  wordsFor('calendar','years year future today times old decades month second week months due days present third meanwhile period century ages happens weeks events');
  wordsFor('school','learn study school university learning education schools student class college teachers academic teacher classes teaching educational universities grade');
  wordsFor('map','centre way around far place ways here areas outside beyond area center middle moving places explore spot');
  wordsFor('chart','following because report improve average performance percent lower common survey development levels price risks rise behavior figure improved progress');
  wordsFor('money','bank benefits spend pay money companies benefit poor cost costs worth expensive spent buy account financial products paid value save economy paying prices millions income spending cheaper rich afford pounds');
  wordsFor('alert','least much problem must little enough hard wrong risk bad serious negative lost struggling issue challenges harm trouble waste difficulty lose harder damage mistakes pressure extremely loss losing issues harmful impossible worry struggle negatively failure concerns missing break attack challenge cut unable');
  wordsFor('music','listening heard hear spoken sounds sound');
  wordsFor('glasses','carefully view looking vision');
  wordsFor('shop','select customers service market offers supply product buying demand shop services');
  wordsFor('hand','help take give taking having hand giving send receive hold held carry hands apply');
  wordsFor('eye','identify see look show shows showed shown seen looked reveal showing check focused appear reflect eye finds');
  wordsFor('bag','work business job company role employees office industry workers jobs professional career workplace management staff worked department businesses colleagues productive organizations employers managers labor project busy');
  wordsFor('flask','research researchers science scientists studied examined scientific evidence innovative surveyed conducted researcher tests engineering');
  wordsFor('flag','first end start started stop begin reach finally race');
  wordsFor('target','want need try trying focus needs achieve action meet goal expected requires expect require needed wanted desire wants aim plans vital plan recommended efforts motivate');
  wordsFor('globe','world local american america countries states americans state united international global earth british region australia country chinese england uk');
  wordsFor('key','important key open free true access close necessary crucial essential');
  wordsFor('med','life health live body disease born stress healthier medical medicine diseases blood lifestyle');
  wordsFor('sun','day morning red summer hot weather light');
  wordsFor('screen','online current system internet program search programs technologies searching digital electronic computer website function');
  wordsFor('apple','food healthy eat foods fruit vegetables');
  wordsFor('mountain','high background');
  wordsFor('radio','news');
  wordsFor('shoe','working physical activities exercise training activity leading run sports fit walking walk active exercising frequently');
  wordsFor('house','home lives building build room built private inside residents house homes families');
  wordsFor('lamp','create ideas idea solve creative learned helpful');
  wordsFor('city','city society community york london cities facilities');
  wordsFor('bowl','eating diet consumption meals meat restaurant diets calories consume');
  wordsFor('heart','support enjoy love interest heart kind helping felt emotional feelings emotions interested friendly satisfaction feeling prefer friend treat willing feels favorite trust welcome');
  wordsFor('game','play games playing fun running game competitive');
  wordsFor('spark','power powerful energy boost');
  wordsFor('person','man individual');
  wordsFor('tree','natural environment growing grow resources exist land environmental nature');
  wordsFor('shield','stay control government helped maintain prevent police security allowed national protection law allowing responsible rules cover safety protect responsibility safe');
  wordsFor('rocket','starting space began succeed faster');
  wordsFor('camera','media video post movie image');
  wordsFor('ticket','available enter');
  wordsFor('car','car driving driven driver drive road');
  wordsFor('dart','goals');
  wordsFor('hat','professor expert');
  wordsFor('cat','animal animals wild species pet');
  wordsFor('phone','call phone');
  wordsFor('scale','weight');
  wordsFor('travel','travel');
  wordsFor('moon','rest night sleep');
  wordsFor('plane','leave went visit distance');
  wordsFor('cloud','climate water air');
  wordsFor('star','unique special rare wonderful');
  wordsFor('leaf','plant');
  wordsFor('fish','fish');
  wordsFor('shirt','fashion');
  // Reuse the original hand-drawn motifs as components in generated picture stories.
  const subject = {
    book:'book', arrow:'direction', tag:'this', link:'of', mask:'you', stop:'no', loop:'around',
    people:'people', plus:'more', compass:'choose', bulb:'idea', speech:'message', stars:'es/estrella',
    balance:'between', clock:'time', pencil:'ja/鉛筆', chain:'together', graph:'rise', brain:'think',
    trophy:'best', tool:'make', connection:'with', calendar:'year', school:'school', map:'ja/地図',
    chart:'higher', money:'money', alert:'question', music:'listen', glasses:'look', shop:'buy',
    hand:'give', eye:'eye', bag:'making', flask:'science', flag:'first', target:'focus', globe:'world',
    key:'key', med:'health', sun:'es/sol', screen:'computer', apple:'fruit', mountain:'ja/山',
    radio:'listen', shoe:'way', house:'house', lamp:'idea', city:'building', bowl:'meals',
    heart:'love', game:'play', spark:'energy', person:'person', tree:'tree', shield:'care',
    rocket:'space', camera:'see', ticket:'ja/切符', car:'ja/電車', dart:'best', hat:'education',
    cat:'ja/猫', phone:'phone', scale:'between', travel:'travel', moon:'night', plane:'ja/空港',
    cloud:'weather', star:'es/estrella', leaf:'nature', fish:'fish', shirt:'own'
  };
  const ink='#183453',cream='#fff8e2';
  const palette=['#ffba45','#ec705c','#5db997','#9297df','#efa5be','#5cc1d2'];
  const path=(d,f='none',s=ink,w=2.6)=>'<path d="'+d+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'"/>';
  const dot=(x,y,r,f,s='none')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" stroke="'+s+'" stroke-width="2.5"/>';
  const g=(x,y,k,z,a=0)=>'<g transform="translate('+x+' '+y+') rotate('+a+') scale('+k+')">'+z+'</g>';
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const accent = (kind,f) => {
    switch(kind){
      case 'car':return path('M-43 9V-5L-30-11L-16-28H15L31-9L43-3V12H-43Z',f)+path('M-23-10L-13-23H11L21-10Z',cream)+path('M0-22V-10')+dot(-25,12,10,ink)+dot(24,12,10,ink)+dot(-25,12,4,cream)+dot(24,12,4,cream);
      case 'bag':return path('M-10-19V-29H10V-19M-36-19H36V25H-36Z',f)+path('M-36-7Q0 9 36-7')+path('M-6-4h12V9H-6Z',cream);
      case 'shirt':return path('M-34-17L-15-29Q0-13 15-29L34-17L27-3L18-9V27H-18V-9L-27-3Z',f)+path('M-8-2h16v8Q0 18-8 6Z',cream);
      case 'camera':return path('M-37-18H-15L-9-26H8L15-18H37V24H-37Z',f)+dot(0,2,15,cream,ink)+dot(0,2,9,ink)+dot(-3,-2,3,cream)+dot(24,-8,3,ink);
      case 'shield':return path('M0-34L28-22V-3Q27 17 0 33Q-27 17-28-3V-22Z',f)+path('M-13 0L-4 9L13-10','none',cream,6);
      case 'game':return path('M-25-17Q0-12 25-17C40-20 47 30 31 22L14 9H-14L-31 22C-47 30-40-20-25-17Z',f)+path('M-29-2H-11M-20-11V7','none',ink,5)+dot(17,0,4,cream)+dot(26,-7,4,ink);
      case 'shoe':return path('M-33-22L-5-15L8 0L33 5Q42 9 38 20H-37Z',f)+path('M-37 12H38M-8-5L1-12M-2 1L6-6');
      case 'alert':return path('M0-29L34 24H-34Z',f)+path('M0-10V5','none',ink,5)+dot(0,14,3,ink);
      case 'target':case 'dart':return dot(0,0,29,f,ink)+dot(0,0,21,cream,ink)+dot(0,0,12,f,ink)+dot(0,0,4,ink)+path('M0 0L33-33M25-25V-33M25-25H33');
      case 'loop':return path('M26-5A26 26 0 1 0 22 14M26-5L11-16M26-5L31-22','none',ink,6)+dot(0,0,9,f,ink);
      case 'plus':return path('M-10-28H10V-10H28V10H10V28H-10V10H-28V-10H-10Z',f);
      case 'chart':case 'graph':return path('M-29 24V7H-15V24M-6 24V-4H8V24M17 24V-21H31V24',f)+path('M-34 24H36M-30-8L-9-17L0-12L23-32M14-32H23V-23');
      case 'stop':return dot(0,0,29,f,ink)+path('M-14-14L14 14M-14 14L14-14','none',cream,6);
      case 'compass':return dot(0,0,32,cream,ink)+path('M-17 20L-8-6L17-20L7 7Z',f)+dot(0,0,4,ink);
      case 'balance':case 'scale':return path('M0-26V26M-13 27H13M-35-18H35M-25-18L-38 8H-12L-25-18M25-18L12 8H38L25-18')+path('M-38 8Q-25 29-12 8ZM12 8Q25 29 38 8Z',f)+dot(0,-18,5,f,ink);
      case 'hat':return path('M-25-8V14Q0 29 25 14V-8Z',f)+path('M-38-8L0-24L38-8L0 5Z',f)+path('M32-5V20')+dot(32,22,4,ink);
      case 'star':case 'stars':return path('M0-32L9-10L32-9L15 6L20 29L0 17L-20 29L-15 6L-32-9L-9-10Z',f);
      default:return dot(0,0,25,cream,ink)+path('M0-18Q2-3 17 0Q2 3 0 18Q-2 3-17 0Q-2-3 0-18Z',f);
    }
  };
  const dedicated = new Set(['car','bag','shirt','camera','shield','game','shoe','alert','target','dart','loop','plus','chart','graph','stop','compass','balance','scale','hat']);
  const scene = (key,step) => globalThis.ChaiciFeaturedArt?.({key,word:key},step);
  function compose(entry, step) {
    const word=entry.word.toLowerCase(), kind=lexicon[word]||'stars';
    const n=hash(entry.key+'|'+entry.deck+'|'+step), color=pick(palette,n), secondary=pick(palette,n+3);
    let svg=scene(subject[kind],step+n%6) || scene('es/estrella',step+n%6);
    if (!svg) {
      svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 400 180');
      svg.innerHTML='<rect width="400" height="180" fill="#f3d8b8"/>';
    }
    // The subject shares visual vocabulary with the hand-authored cards; its backdrop and
    // supporting objects are individually composed using the word, sense and example.
    const example=typeof notes!=='undefined' && notes[entry.key]?.[2] || '';
    const props=(example.toLowerCase().match(/[a-z]+/g)||[]).map(w=>lexicon[w])
      .filter(m=>m && m!==kind && dedicated.has(m));
    const symbol=pick(props.length ? props : ['star','compass','target','plus','loop'],n>>>7);
    const image=svg.lastElementChild;
    if (image && dedicated.has(kind)) image.remove();
    if (image && !dedicated.has(kind)) {
      const wrapper=document.createElementNS(NS,'g');
      wrapper.setAttribute('transform','translate('+(180+n%41)+' '+(86+(n>>>6)%13)+') scale(.90) translate(-200 -90)');
      svg.append(wrapper);wrapper.append(image);
    }
    const own=dedicated.has(kind) || !image;
    const tilt=(n>>>12)%17-8;
    let decor=own?g(192+n%17,90,1.58,accent(kind,color),tilt):'';
    const side=n%2?1:-1;
    decor+=g(200+side*(91+(n>>>3)%15),51+(n>>>8)%59,.56,accent(symbol,secondary),tilt*2);
    // A letter-by-letter ribbon encodes the word, not a serial number or color swap.
    const len=Math.min(16,Array.from(word).length);
    const tiles=Array.from(word).slice(0,len).map((ch,i)=>{
      const code=ch.codePointAt(0),y=(code%5)*1.35;
      const diamond=path('M0 0L4-6L8 0L4 6Z',pick(palette,code+step),ink,1.1);
      return g(200-5*len+10*i,153+y,.9,diamond,code%7*7-21);
    }).join('');
    const layer=document.createElementNS(NS,'g');
    layer.setAttribute('stroke-linecap','round');layer.setAttribute('stroke-linejoin','round');
    layer.innerHTML=decor+tiles;svg.append(layer);
    svg.setAttribute('aria-label',entry.word+' · 词义联想插画，非逐字翻译');
    svg.dataset.family=kind;
    return svg;
  }
  function create(entry) {
    const step=version(entry.key);
    const svg=globalThis.ChaiciFeaturedArt?.(entry,step) || compose(entry,step);
    svg.dataset.word=entry.key;
    if (!svg.dataset.family) svg.dataset.family='featured';
    svg.setAttribute('role','img');
    svg.setAttribute('width','100%');svg.setAttribute('height','100%');
    svg.setAttribute('preserveAspectRatio','xMidYMid slice');
    svg.style.cssText='display:block;position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    return svg;
  }
  function change(entry) {
    const value=(version(entry.key)+1)%1000000;
    variants.set(entry.key,value);
    try { localStorage.setItem(storage(entry.key),String(value)); } catch {}
    for (const node of document.querySelectorAll('svg[data-word]')) {
      if (node.dataset.word===entry.key) node.replaceWith(create(entry));
    }
  }
  // A given word always receives the same drawing until the reader chooses to remix it.
  function diversify(entries) { for (const entry of entries) version(entry.key); }
  return {create,change,diversify};
})();
