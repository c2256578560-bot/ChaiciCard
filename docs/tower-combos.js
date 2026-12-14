/* 拆词 · 词性联击与语义共鸣。No DOM, storage, network or RNG.
   Input: two distinct cards in play order; pass the full entry, not a quiz gloss. */
(function (host, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else host.ChaiciTowerCombos = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const split = s => s.trim().split(/\s+/);
  const norm = v => typeof v === 'string' ? v.trim().normalize('NFC').toLowerCase() : '';

  // Explicitly map only the current noun cards, not every future foreign entry.
  // In particular, French "pain" and "chat" are not the English words.
  const foreign = new Map();
  function nouns(deck, source, target) {
    const refs = split(target);
    split(source).forEach((w,i) => foreign.set(deck+'/'+w, refs[i]));
  }
  nouns('ja','水 猫 人 朝 山 電車 切符 駅 地図 空港 図書館 教室 鉛筆 辞書 宿題 花火 木漏れ日 夕焼け 雪景色 星空',
    'water cat person morning mountain train ticket station map airport library classroom pencil dictionary homework fireworks sunlight sunset snowscape stars');
  nouns('es','agua gato pan casa sol tren billete estación mapa aeropuerto biblioteca aula lápiz libro cuaderno amanecer brisa arcoíris bosque estrella',
    'water cat bread house sun train ticket station map airport library classroom pencil book notebook dawn breeze rainbow forest star');
  nouns('fr','eau chat pain maison soleil train billet gare carte aéroport bibliothèque classe crayon livre cahier aurore brise arc-en-ciel forêt étoile',
    'water cat bread house sun train ticket station map airport library class pencil book notebook dawn breeze rainbow forest star');
  function identity(card) {
    const key = norm(card?.key);
    const [prefix, tail] = key.split('/');
    const deck = norm(card?.deck) || (tail ? prefix : 'cet4');
    const word = norm(card?.word) || tail || key;
    const english = ['cet4','cet6','en','en-us','en-gb'].includes(deck);
    const topic = english ? word : (foreign.get(deck+'/'+word) || '');
    return {key, word, english, topic};
  }

  const names = new Map(Object.entries({
    n:'名词', v:'动词', adj:'形容词', adv:'副词', pron:'代词', det:'限定词',
    art:'冠词', num:'数词', prep:'介词', conj:'连词', aux:'助动词', int:'感叹词', prefix:'前缀'
  }));
  const aliases = new Map([
    ['noun','n'],['verb','v'],['vt','v'],['vi','v'],['adjective','adj'],['adverb','adv'],
    ['pronoun','pron'],['article','art'],['determiner','det'],['preposition','prep'],
    ['conjunction','conj'],['auxiliary','aux'],['interj','int'],['interjection','int'],
    ...Array.from(names, ([code, name]) => [name, code])
  ]);
  // Only used if the card did not include a dictionary tag. The four CET entries
  // glossed as multiword phrases are classified here as their standalone words.
  const fallback = new Map();
  for (const [tag, words] of Object.entries({
    n:'contrast word words student students school university teacher teachers book books library water bread cat dog train sun moon station ticket car city friend friends star apple orange life death energy fire ice wind rain light day night time money gold heart mind body man woman people child children food morning evening',
    v:'eat drink run walk play work study read write love hate learn teach ask give take know think do does have has am is are be was were can will go come start begin end stop',
    adj:'due good bad happy sad big small large little great huge strong weak right wrong true false hot cold high low easy difficult hard soft fast slow new old light dark rich poor young healthy positive negative',
    adv:'regardless quickly slowly often never always now very really',
    pron:'i you they he she we it us them me',
    art:'a an the', prep:'of from to for with without on in at', conj:'and or but if'
  })) split(words).forEach(w => fallback.set(w, (fallback.get(w) || []).concat(tag)));
  fallback.set('according',['v']);

  function tags(card) {
    if (!card) return [];
    const out = new Set();
    function add(value) {
      const tag = aliases.get(value) || value;
      if (names.has(tag)) out.add(tag);
    }
    for (const value of Array.isArray(card.pos) ? card.pos : [card.pos])
      norm(value).split(/[^a-z\u3400-\u9fff]+/).forEach(add);
    if (out.size) return Array.from(out);
    // Don't turn "pron." into "n." or infer a POS from parenthetical examples.
    const raw = norm(card.meaning) || norm(card.definition);
    const gloss = raw.replace(/[（(][^（）()]*[）)]/g, ' ').replace(/[（(][^（）()]*[）)]/g, ' ');
    for (const match of gloss.matchAll(/\b([a-z]+)\./g)) add(match[1]);
    if (out.size) return Array.from(out);
    const {word,english,topic} = identity(card);
    if (!english) return topic ? ['n'] : [];
    return (fallback.get(word) || []).slice();
  }
  const classify = card => tags(card)[0] || '';
  const posLabel = card => names.get(classify(card)) || '';

  // A word may belong to several families. Stronger, more specific relationships
  // win; at most one resonance is ever paid, no matter how many sets overlap.
  const groups = new Map();
  function link(label, text) {
    const relation = {label};
    for (const word of split(text)) {
      if (!groups.has(word)) groups.set(word, new Set());
      groups.get(word).add(relation);
    }
  }
  const synonyms = [
    'big large','huge enormous','important crucial vital essential','small tiny','begin start',
    'end finish','increase raise','reduce decrease','difficult hard','easy simple','happy glad',
    'choice option','choose select','help assist','quickly rapidly','maybe perhaps','answer reply',
    'children kids','friend companion','skill ability','book volume','goal aim','speak talk',
    'center centre','toward towards','idea concept','effect impact','improve enhance'
  ];
  const contrasts = [
    'good bad','right wrong','true false','high low','large small','big small','hot cold','strong weak',
    'old new','old young','slow fast','rich poor','more less','increase reduce','increase decrease',
    'positive negative','start stop','begin end','first last','day night','love hate','give take',
    'early late','easy difficult','open closed','inside outside','public private','with without',
    'always never','before after','above below','up down','same different','success failure',
    'succeed fail','win lose','remember forget','light dark','life death','come go','buy sell',
    'together apart','everything nothing','close open','full empty','gain loss','higher lower'
  ];
  synonyms.forEach(set => link('近义',set));
  contrasts.forEach(pair => link('反义',pair));
  const forms = [
    'i me my myself','she her herself','he him his himself','you your yourself','we us our ourselves',
    'they them their themselves','it its itself','is am are was were be being been','do does did done doing',
    'has have had having','say says said saying','write writing written wrote','give given giving gave',
    'take took taken taking takes','know known knows knew','come comes coming came','think thought thinking',
    'make makes made making','find found finding finds','teach teaches taught teaching','ask asking asked',
    'eat eating ate eaten','read reading','choose chosen choice choices','receive received','buy buying bought',
    'go goes went gone going','see seen saw seeing','grow grows growing growth','hear heard','keep kept keeping',
    'use used using useful','get gets got getting','show shows shown showed showing','drive driven driving driver',
    'leave left leaving','change changing changed changes','work works working worked',
    'play playing played','know known knowledge','build built building','learn learned learning','teach teacher teachers teaching',
    'want wants wanted','hold held','lose loss losing lost','study studied studies',
    'call called calling','close closed','start started starting','mean means meaning','spend spent spending',
    'form forms','become becomes becoming became','meet met','love loved','walk walking','develop developed developing development',
    'improve improved improving','run running ran','pay paid paying','turn turns turned','decide decided decision decisions',
    'help helps helped helping helpful','care carefully','create created creating creative','save saved','bring brought brings',
    'hearing hear heard','lead leads leading led','provide provides providing','speak spoken','feel feels felt feeling feelings',
    'increase increased increasing increasingly','reduce reduced reducing','woman women','child children','man men',
    'person people','word words','city cities','country countries','job jobs','book books','employee employees',
    'question questions','individual individuals','story stories','family families','class classes','year years',
    'day days','week weeks','month months','hour hours','school schools','idea ideas','big biggest','small smaller',
    'high higher highly','low lower','easy easier easily','old older','hard harder','large larger largest',
    'health healthy healthier','good better best','long longer','early earlier','positive positively','negative negatively'
  ];
  forms.forEach(set => link('词族',set));
  const themes = {
    校园:'school schools book books library class teacher teachers student students professor college university universities classes classroom homework education educational academic campus lesson grade schoolwork',
    书卷:'read reading write writing written book books journal library paper letter story stories text author authors notebook dictionary pencil notes passage passages paragraph paragraphs essay',
    研习:'skill skills study studies studied school schools read reading learn learned learning teach teaching knowledge understanding training practice homework tests questions answers question answer',
    言语:'say said saying says tell told ask asked asking speak talk talking listen listening hear heard spoken conversation conversations language word words communication english',
    学术:'science scientific research researchers researcher scientist scientists survey surveyed data report reports findings evidence study studies journal experts expert engineering',
    出行:'train ticket station map airport travel car drive driver driving road distance trip flight walk walking',
    星野:'sun moon stars star sunset morning dawn sunlight rainbow snowscape breeze sky light night summer weather air earth mountain forest fireworks',
    山林:'forest animal animals mountain water plant pet cat dog fish wild nature species earth environmental climate environment tree',
    餐桌:'eat eating meal meals fruit bread vegetables meat food foods diet diets water drink restaurant calories fish apple orange consumption',
    生命:'life live living health healthy healthier body physical blood heart disease diseases medical medicine sleep weight exercise exercising sports',
    心绪:'happy sad worry stress anxiety mental emotions emotional brain brains mind feeling feelings feel felt love',
    家园:'family families house home homes mother parents children child kids friends friend people person adults young age older',
    职场:'job jobs work working workers employee employees company companies workplace employers business businesses career professional colleagues industry office labor managers staff management',
    财富:'market value cost costs money pay paid paying spend spending save financial income price prices expensive afford cheaper economic economy buy buying rich poor account',
    数码:'digital information internet online computer electronic technology technologies website video phone media games game program programs',
    时光:'time times minute minutes hour hours day days morning night week weeks year years ago now today months month decades century past future present',
    进取:'try tried trying effort efforts achieve achievements goal goals succeed success successful progress improve improvement challenge challenges opportunity opportunities',
    择路:'choose select choice choices options option decision decisions decide decided plan plans direction',
    变迁:'change changes changed changing become becoming development develop developed developing grow growing growth rise increase increased increasing',
    方位:'left right near far inside outside behind ahead forward back side center centre up down over under top front middle',
    环游:'world international country countries global american americans america england london british australia uk chinese york cities city',
    结伴:'together share sharing group groups team teams community members support relationship relationships connections interact interactions society social',
    守护:'safety health safe help protect protection avoid prevent risk risks harm harmful damage security care',
    起居:'morning water bread breakfast house home sleep night sunlight sun',
    探索:'wonder idea think thought thinking assume guess consider considered believe believes believed seem seems perhaps maybe possible suppose expect expected likely opinion opinions doubt probably evidence prove proves reason reasons true fact reality',
    解答:'ask asking asked guess question questions answer answers reply tell told result results know understand identify identified explain explained clear clearly why how what problem problems solve solution difficulty difficult easy',
    考场:'test tests answer answers questions question passage passages direction directions writing reading blank blanks unfinished section choice choices comprehension listening paper item statement statements exam practice grade task tasks',
    笔记:'list notes word words paragraph paragraphs letter reading read write writing sheet line paper mark marked marking pen pencil book books notebook dictionary library',
    速度:'slow fast quickly faster rapid immediately soon minutes time late early earlier later delay finally already yet now eventually',
    起落:'low lower high higher growth grow growing decline rise increase increased reduce reducing drop fall boost gain loss rate rates prices level levels decrease change changes',
    方向:'go goes went going come came comes coming bring brings brought send return leave left stay move moving walk run visit enter reach follow followed drive driving travel carry turn turns turned step',
    日常:'regular regularly often frequently never sometimes once twice again always daily usually rarely generally every today now morning night everyday habits habit lifestyle normal',
    尺度:'big biggest huge enormous large larger largest small little size scale amount number numbers few fewer many most much several average percent half more less majority enough full total range millions hundreds',
    人称:'i you he she it we they our your his her their my its us me them him myself yourself ourselves themselves itself',
    疑问:'who what which why where how when whether anyone whatever anything someone something',
    归属:'my mine your yours his her hers their theirs our ours its own owner belong',
    范围:'some any all every each both only whole most either everyone anyone someone everything something anything nothing individual common particular specific',
    比较:'more less better best higher lower faster harder easier larger largest biggest longer earlier later older fewer greater most least specially rather compared than same similar different difference differences',
    否定:'not no never non nothing neither without unable impossible wrong negative avoid prevent stop lack',
    无界:'can could will would should must might may able unable possible impossible allow allowed allows enable enables necessary need needs require requires required',
    时态:'be am is are was were been being do did does done have has had having',
    因果:'because since so thus cause causes caused causing result results effect effects affect affected impact impacts influence lead leads led consequences reason reasons due why therefore',
    递进:'and also or but though although even however yet despite while whether instead rather both either only more further too besides',
    定位:'the a an this that these those here there which such another other others first second third next last',
    交易:'shop market business companies businesses offers offer customers consumers products product services service supply demand buy buying pay cost price prices value sale spent spend spending income',
    行动:'plan plans try tried trying need needs have want wants wanted decide decided aim choose selected select start begin complete act action do does doing did done make made making makes prepare finish job work task tasks',
    创作:'create created creating creative make making made build building built produce design designed ideas idea develop developing products project art shape new innovative unique imagination',
    选择:'want wants wanted prefer like love enjoy favorite interest interested interesting popular famous fun happy special wish desire willing',
    进阶:'important importance serious necessary critical significant major key crucial essential vital main focus focused attention especially particularly useful helpful benefit benefits advantage value quality',
    强度:'strong power powerful force energy physical body ability strength hard fight attack hit protect protection damage harm harmful risk security safety',
    评判:'bad good better best positive negative poor perfect fine great wonderful wrong right useful successful effective helpful excellent quality',
    色彩:'light dark black white red green blue rainbow yellow sun eye image vision',
    故事:'story stories book books author authors character history past present future ago years previous before after began begin start end once time event events reality experience experiences',
    社会:'group groups community people human humans society social public government department organization organizations policy law police state states national country countries population city cities residents',
    角色:'teacher teachers student students worker workers doctor driver professor employee employees employers manager managers expert experts researcher researchers scientists staff leaders owner author authors job career',
    发声:'sound sounds spoken say says saying said talk speak hear heard listen listening voice music song phone message communication video language',
    运动:'play playing game games sports team teams run running walk walking race training exercise exercising fit activity activities physical weight body movement speed performance',
    线索:'look looking looked see seen sight image figure appear reflect view sign notice attention identify spot search reveal focused vision eye clear obvious',
    传讯:'news media information message text video movie story stories post response letter online website internet report reports reported published publishing phone',
    手记:'hand hands write written writing notes paper books expression words terms language meaning text vocabulary sentence phrase',
    对话:'hi welcome please oh yeah yes okay no agree think believe express opinion opinions argue explain advice suggest suggests suggested recommend recommended claim trust belief',
    数理:'one two single first total multiple percent amount rate average figure calculate measures number numbers degree half quarter pounds scale weight twice size range',
    方圆:'from to by into in out on off near away over through under above against around between across outside within behind beyond inside toward past along up down',
    刻度:'still just always now already yet soon then finally following during after before until recently former later earlier ago previous period meanwhile time term ages currently ultimately',
    语势:'very really quite simply actually almost especially mostly pretty extremely completely highly nearly slightly fully clearly strongly enough indeed exactly definitely largely',
    规则:'if whether condition conditions case cases rules system law order sort follow control allowed allowing limited limits free able might possible',
    社群:'people members participants friends colleagues family organizations peers groups teams community individuals meeting share sharing role interact attend support encourage engage involved together united activities',
    生活:'home daily normal everyday live lives life living family personal self age born gender male woman boys children ages people neighbors parents behavior behaviors active lifestyle habits routines things',
    来往:'visit travel trip place places locations land city local area areas region part country society culture traditional fashion history language international population environment natural',
    机遇:'possible potential chance chances opportunity opportunities growth success experience advantage useful positive important trend future popular widespread',
    连结:'connect connection connections relationship relationships related link linked attached associated associate include includes including included involve involves involved depend depends corresponding joined following together',
    范畴:'kind kinds type types variety various sort part parts group groups level levels subject general specific example cases consists contains including common others differences',
    增补:'add added additional extra plus benefit advantage amount more further another improve larger increase raise new',
    比赛:'game games competitive team goal goals win award success race play performance training practice productive effort sports result results struggle active',
    自信:'feel feelings confident confidence motivation motivate encourage talent intelligence ability expectations willing believe positive potential improve achieve progress',
    重任:'responsibility responsible chief leader leaders role management manage control power decision important importance emphasis task work staff employee job public maintain',
    步骤:'step process method methods ways way try approach plan planning strategies solutions advice apply use actions action achieve study conduct conducted examined concluded evidence data research',
    解困:'issue issues question questions problem problems difficulty trouble challenges struggle struggling pressure worry risk risks mistakes solve face facing overcome suffer avoid deal situation situations matters matter complex critical',
    交通:'road drive driving car transport system access facilities public place service traffic line station heavy busy direction',
    运动场:'head body hand hands eye heart face weight physical strength pressure force heavy carry muscle exercise active rest health',
    场景:'space land area places place room home house building setting background outside inside location position',
    转折:'new change changed changes adapt developing development continue stand remain remains replace break turn shift rather instead different vary result',
    判断:'true real really likely think believe agree expected suggested judge sense opinion reason point knowledge understand aware awareness cause assume',
    遭遇:'happen happens happened experience experiences events time recently since past take chance opportunity event place',
    物件:'thing things products price worth value prices benefit waste resources money time amount free bank costs financial pay account save buy',
    生态:'water air environment earth natural resources nature land impact climate energy fuel waste food consumption consume clean protect',
    边界:'common unusual normal strange unique traditional special rare different average general extreme regular popular usual same',
    心境:'positive feelings pleasure success satisfaction stress anxiety negative happy health joy love emotion emotions mental attitudes opinion',
    交互:'computer internet electronic information data digital technology system design model application function performance programs access user control intelligence',
    驱动:'want need needs reason motivation cause actions goals boost promote influence encourage effects efforts support improve aim achieve productivity importance',
    估算:'about around nearly almost mostly exactly amount average overall',
    识别:'name named identity status john people person student author title',
    认知:'sure certain know aware think realize understand determine decide ensure clear',
    变量:'cause reason factors effect effects contribute affect influence change results tend',
    样本:'one ones example student students group among all some overall number average',
    描绘:'aspects features details side sides include opinion views compare contrast different similar',
    课程:'course classes class training exam study school learning language teacher',
    气候:'hot cold temperature summer sun rain weather air heat climate',
    相处:'friendly help care treat respect friend family trust support',
    所需:'available necessary need needed require required enough resources supply money',
    在场:'here there exist missing lost find found place placed present absence',
    补充:'else something anything someone anyone other more additional',
    频度:'ever sometimes often always rarely never usually constantly once',
    探路:'new recent current currently latest now today future next later development modern change changes changing technology technologies beyond explore search searching find finding discover opportunity opportunities unknown chance'

  };
  for (const [name, words] of Object.entries(themes)) link(name,words);
  // Phrases are directional: "make sense", not "sense make".
  const phrases = new Set([
    'i am','you are','they are','we are','he is','she is','it is','there is','there are',
    'make sense','take care','make sure','make money','ask questions','save time','pay attention',
    'read books','learn english','study english','teach english','speak english','play games','go home','go back','at home','at school','at work','on time','on average',
    'for example','in fact','in general','in particular','in contrast','in order','of course',
    'according to','due to','based on','regardless of','look at','focus on','lead to','rely on','good at',
    'well known','a lot','lot of','bit of','per day','per year','appropriate for','cut down','set up','put on','let go','at least','take part','point out','look after','move on','pay for',
    'carry out','check out','stick to','depend on','depends on','apart from','concerns about',
    'write about','think about','talk about','care about','learn about','worry about','ask about',
    'look for','outside of','instead of','short term','long term','have fun','of all','more likely',
    'cover up','stand out','come from','derived from','by far','go through','walk through','stay up',
    'take off','turn off','turn on','as long','how about','as much',
    'but also','no one','at all','on earth','move away','ready for','ask for','make up',
    'put off','take place','sign up','take over','find out','give up','go out','get up',
    'such as','as well','rather than','more than','less than','every day','next year','last year'
  ]);
  function resonance(a,b) {
    if (!a.topic || !b.topic) return '';
    if (a.topic === b.topic) return '同义';
    if (a.english && b.english && phrases.has(a.word+' '+b.word)) return '搭配';
    const other = groups.get(b.topic);
    for (const g of groups.get(a.topic) || []) if (other?.has(g)) return g.label;
    return '';
  }

  function evaluate(previous, current) {
    const result = {damage:0,block:0,heal:0,label:'',joint:'',resonance:''};
    const a = identity(previous), b = identity(current);
    if (!a.word || !b.word || a.word === b.word || (a.key && a.key === b.key)) return result;
    const left = tags(previous), right = tags(current);
    const same = left.find(tag => right.includes(tag));
    if (same) {
      result.joint = names.get(same)+'联击';
      result.damage = 3;
    } else {
      const family = [
        ['指代',['n','pron']], ['修饰',['adj','adv']], ['助力',['v','aux']],
        ['限定',['art','det','num']], ['衔接',['prep','conj']]
      ].find(([,types]) => left.some(t=>types.includes(t)) && right.some(t=>types.includes(t)));
      if (family) {
        result.joint = family[0]+'联击';
        result.damage = 2;
        result.block = 2;
      }
    }
    const name = resonance(a,b);
    if (name) {
      result.resonance = name+'共鸣';
      result.damage += 4;
      if (['同义','近义','生命','守护'].includes(name)) result.heal = 1;
    }
    result.label = [result.joint, result.resonance].filter(Boolean).join(' · ');
    return result;
  }
  function topics(card) {
    const matches = groups.get(identity(card).topic);
    return matches ? Array.from(matches, group => group.label)
      .filter(label => Object.hasOwn(themes,label)) : [];
  }
  return Object.freeze({classify, tags, posLabel, topics, evaluate});
});
