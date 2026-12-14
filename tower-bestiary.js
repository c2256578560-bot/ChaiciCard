/* 词界回响 · 云梯异兽志. Local, deterministic and independent of the player's save.
   Each chapter has its own 18 common encounters, 5 elites and 2 guardians. */
(function(root,factory){
  'use strict';
  const api = factory();
  if(typeof module==='object' && module.exports) module.exports=api;
  else root.TowerBestiary=api;
})(typeof globalThis!=='undefined'?globalThis:this, function(){
  'use strict';
  const zones = Object.freeze(['萤露林','潮音港','余烬城','霜镜峰','星穹馆']);
  // Each row: name, silhouette, livery, headpiece, opening HP, attack,
  // rhythm and field note. Positions in this ledger are stable save IDs.
  const ledger = [
`墨滴怪 drop aqua sprout 35 6 ripple 答对两个词，试着打出造句奥义。
绿芽蜗牛 snail jade sprout 40 5 shelter 蜗壳会挡住第二轮攻势，先发制人。
蓬松菌菇 mushroom berry petal 38 5 bloom 趁伞盖收拢，把能量留给高伤害词。
薄荷跳蛙 frog jade leaf 39 6 leap 落地后会歇一拍，起跳时先护盾。
借书狸 cat amber feather 43 5 swipe 先抓再躲；用名词起手更稳。
书脊甲虫 beetle aqua horn 41 6 rampart 甲壳会越叠越厚，趁早多打伤害。
折页灵 book plum leaf 46 5 flutter 翻到第三页前尽量清空手中输出牌。
蒲公英兔 hare honey petal 40 6 dash 第一跳最重，名词和逐风牌都能救急。
苔灯蛾 moth jade moon 44 6 pulse 亮翅只护盾，收翅才会攻击。
雨滴团雀 bird sky sprout 42 6 gale 用低费牌连击，别让它等到第三轮。
圆帽刺猬 hedgehog amber acorn 47 5 armor 卷成球时留意它下回合的护盾。
花铃蜥蜴 axo rose petal 49 6 twin 两次甩尾后会缩进花苞。
蘑伞幽灵 ghost jade acorn 51 6 blink 看清攻击预告，消失时全力反攻。
栗壳小卫士 knight honey leaf 45 7 parry 守势切换很快，破盾后再打高伤。
萤草幼鹿 deer jade flame 50 6 rise 鹿角逐渐发亮，尽早触发一次共鸣。
夜读枭 owl plum glasses 52 7 ripple 第三轮猛扑前，别错过造句机会。
眠梦小蛇 serpent sky moon 54 6 lull 休眠后扑咬，预留能挡伤害的词。
沉木龟 turtle amber sprout 55 6 bunker 头两轮持续缩壳，用高伤害连招破盾。
金枝巡林使 deer honey antler 60 7 rise 它会逐步加速，尽快凑齐两个动词。
绯绒花后 moth berry crown 64 8 pulse 展翅时没有攻击，抓住空隙打伤害。
古藤拳石 golem jade sprout 70 7 bunker 岩盾起得早，较长的句子更适合破盾。
蚀月枭 owl plum crown 68 8 eclipse 留意第三轮，护盾和回复都用得上。
弯月灵狐 fox sky moon 73 8 blink 反扑前短暂隐身，不要浪费护盾。
噬页龙 dragon amber horn 91 8 crush 以联击、共鸣或奥义打断噬页。
森海鹿王 stag jade antler 88 8 mirror 看见鹿角聚光，优先击破上一轮护盾。`,
`浪花团子 drop sky fin 51 6 leap 水花落下后抓紧反攻。
贝壳信使 snail peach pearl 54 7 bunker 护盾连续出现，选有加伤的词破壳。
泡沫海兔 hare aqua fin 55 7 dash 开局大跳，守望牌先接住。
墨蓝水母 jelly sky moon 57 6 pulse 伞盖发亮时不出手，安心进攻。
巡湾螃蟹 crab amber sailor 53 7 twin 双钳交替夹击后，只会收起外壳。
潮痕书怪 book aqua shell 55 6 flutter 连续翻两页后出现重击。
鲸歌飞鱼 fish plum pearl 56 7 gale 看清第一次护盾，第三次拍尾最重。
珍珠小獭 otter honey pearl 54 7 swipe 小獭会后撤抱珠，趁它退后打出连招。
海盐钟灵 bell sky sailor 60 7 lull 钟声静下来的下一轮要先保命。
绸带海蛇 serpent aqua shell 59 8 blink 它潜行时只设盾，浮上来才是重击。
船灯海马 horse rose flame 61 7 rise 灯芯一轮比一轮亮，速战速决。
珊瑚小鲵 axo peach coral 63 7 bloom 珊瑚初生时没有攻击，多打动词。
琥珀寄居蟹 crab honey acorn 64 7 parry 甲壳与反击交错，优先考虑下一次防守。
灯塔鸥 bird sky sailor 60 8 dash 第一次俯冲最凶，随后留有空当。
漩涡盾鱼 fish jade spiral 62 8 rampart 鳍盾会变厚，别一直被动防守。
溺光幽灵 ghost plum pearl 65 7 shelter 浮出水面时有盾，而后连续进攻。
深礁海龟 turtle aqua coral 66 8 armor 珊瑚甲护身后攻击更强。
沉钟鲸 whale sky shell 68 8 ripple 第三次潮汐最强，提前补足生命。
锚链守卫 knight aqua sailor 76 8 parry 重击在防守之后，看到意图再用道具。
怒潮剑鱼 fish amber horn 79 9 dash 第一次冲刺就有重伤风险。
拾梦章鱼 octo plum glasses 83 8 blink 它先潜入墨水，再从背面猛扑。
岛背巨龟 turtle jade coral 87 8 bunker 厚盾能挡住零散输出，连招优先。
红帆船长 otter berry sailor 89 9 eclipse 船长先布防，第三次号令才会猛攻。
潮汐鲸母 whale aqua crown 112 9 tide 用连招化解巨浪，潮落时全力反击。
沉港龙螺 snail peach coral 109 9 bastion 涡旋蓄力时先破壳，别留到回合结束。`,
`铁屑火精 drop amber flame 63 8 rise 火星会越来越旺，前两轮争取压低血量。
铆钉小鼠 mouse honey cog 66 8 dash 先防扑击，后攻空当。
红铜铃 bell amber cog 64 8 pulse 钟只在双数轮重响，单数轮先破防。
锻炉蝙蝠 bat berry horn 67 7 swipe 利爪后撤时只有少量攻击。
灰烬书灵 book ash flame 70 8 flutter 燃尽的书页会在第三轮爆开。
炭火角虫 beetle amber cog 72 7 rampart 甲壳由薄变厚，尽早用连击穿透。
窑口蜥蜴 axo berry ember 69 9 leap 冒火时先保命，落地后再反攻。
沸石拳偶 golem honey ore 73 7 bunker 石拳慢热，能量优先用来破盾。
熔铅齿轮 wheel amber cog 71 8 parry 每隔一轮反击，留意装甲。
矿道鼹鼠 mouse ash lamp 74 8 blink 钻地时只护盾，再出现会猛扑。
焰舌小蟒 serpent amber ember 75 9 twin 喷吐两次后会短暂收拢。
铜翼信鸦 bird ash feather 76 9 gale 第三轮疾风一击最重，先补盾。
烛芯幽灵 ghost honey flame 78 8 lull 熄灭后会复燃，留意下一次攻击。
火漆封印 knight berry ore 77 8 armor 硬化期回复血量，别硬挨反击。
热砂蜗牛 snail amber lamp 80 8 shelter 首次收壳后连续攻击，尽快拆盾。
赤焰炎犬 wolf berry horn 78 9 ripple 在第三轮前用好能量，别等它蓄满火。
灰釉石狮 lion ash cog 82 9 eclipse 前两轮进攻兼守，第三轮会重扑。
炉门角龙 dragon honey ore 83 9 bloom 炉门合拢时集中力量破盾。
炽轮裁决者 wheel berry crown 91 10 rise 轮盘越转越快，优先连续答对出牌。
金焰狮王 lion amber flame 95 10 dash 第一扑最重，撑住后有喘息机会。
溶岩天牛 beetle ash horn 98 9 bunker 甲壳厚重，用加伤或反应打穿。
钟楼夜巡 bat plum lamp 101 9 pulse 亮灯只护盾，熄灯后将有重击。
燃铁督军 knight honey plume 105 10 parry 督军出手有节律，别让薄盾骗走回合。
百炉巨像 golem amber crown 134 10 forge 用搭配共鸣打断炉心；蓄力前会升温。
赤羽不死鸟 phoenix berry plume 127 10 wing 破除羽盾才能削弱它的下一次俯冲。`,
`冰花兔 hare snow snow 75 9 leap 冰面起跳很快，优先守望再输出。
雪帽菇 mushroom plum snow 78 8 bloom 蘑菇第一轮只结冰，不必消耗防具。
紫晶寄居蟹 crab plum ore 76 9 rampart 壳上晶体会变厚，连续进攻更好。
雪镜狸 cat sky glasses 77 9 swipe 收爪时伤害小，适合打出连续动词。
水晶翅蛾 moth snow gem 81 9 pulse 展翅时不会攻击，不用过量护盾。
冰锋犀甲 beetle aqua ore 79 9 armor 先看防具，再决定是否用高伤奥义。
落雪灵狐 fox snow leaf 80 10 blink 它会在雪幕中隐身，随后猛扑。
薄霜幼狼 wolf sky moon 82 10 dash 用守望挡第一击，之后连续进攻。
白雾钟精 bell snow moon 84 9 lull 钟音停下后会有重击，别提前浪费护盾。
寒灯小鬼 ghost plum lamp 83 9 ripple 第三轮前优先防住寒光。
冰湖水母 jelly aqua snow 86 9 shelter 第一轮额外结盾，趁早抢伤害。
雪橇水獭 otter sky plume 87 10 gale 滑行加速后第三次撞击最痛。
镜背刺猬 hedgehog snow gem 89 9 bunker 背刺会连护两轮，必要时改用奥义。
飞雪游龙 dragon aqua antler 90 10 rise 它按回合蓄势，早一点出高伤。
冰棱石偶 golem sky ore 91 10 parry 盾墙后是反击，看敌方意图再防御。
白夜猫头鹰 owl snow glasses 88 10 flutter 第二轮伤害轻，第三轮留意生命值。
镜花双尾狐 fox plum gem 93 10 twin 两次进攻后有空当，趁机补足血量。
雪谷章灵 octo sky snow 94 10 eclipse 前两次墨冰兼护盾，第三次集中进攻。
凛冬雪狮 lion snow crown 103 11 dash 优先抵挡扑咬，再转向输出。
冰棘护林者 stag aqua ore 107 10 armor 冰刺结盾后会反攻，留好招架余地。
霜原巨狼 wolf plum snow 110 11 rise 嚎叫一轮比一轮重，用奥义提前压血。
北极星使 knight sky moon 115 10 blink 收起星光后紧跟一次突击。
银翼雪隼 phoenix snow gem 119 11 gale 先攻破薄盾，不给它第三次俯冲。
镜霜龙 dragon snow crown 146 11 glacier 击破镜盾可打断冰息；半血后盾更厚。
冻土长夜狼 wolf sky antler 150 11 howl 连招能打断狼嚎；第二轮就会蓄力。`,
`星尘胶团 drop plum star 86 10 pulse 星尘闪亮时只护盾，变暗后重击。
拾星飞鼠 mouse rose star 88 10 leap 第一次跳跃很痛，守住后再反攻。
银河蝠 bat sky moon 87 10 swipe 撤翼时伤害小，趁机打出奥义。
字缝小妖 book plum glasses 90 10 flutter 翻至第三页前要准备防守。
摆钟星使 bell honey spiral 89 10 rise 钟响三次渐强，优先动词速攻。
星屑泡鱼 fish sky star 92 11 dash 第一轮先防冲击，鱼尾回转时转攻。
占星猫 cat plum moon 94 10 blink 闭眼时专心破盾，睁眼前及时防守。
彗尾流萤 moth berry star 93 11 gale 掠过两轮后会重击，优先守住第三轮。
刻度齿轮 wheel sky spiral 95 10 armor 转轴停下时用长句打破防御。
墨羽夜枭 owl plum feather 96 11 ripple 抓住第二轮轻击的机会集火。
坠星龙蛇 serpent rose gem 97 10 lull 先听星轨静默，之后小心重击。
天河提灯客 jelly honey lamp 99 11 shelter 灯火初生时有护盾，随后偏向攻击。
暗面幽灵 ghost ash moon 100 11 twin 坚持两轮，第三轮只需拆盾。
极光天马 horse aqua plume 98 11 parry 看见它低头防御后，留意下一轮。
星图司书 otter plum glasses 102 11 rampart 书架层层立起，趁薄盾时多打伤害。
书海浮鲸 whale sky star 103 11 bloom 它第一次下潜时不会攻击。
藏星巨龟 turtle plum gem 105 11 bunker 两度缩壳后会突然发起攻击。
星云角兽 stag rose antler 106 12 eclipse 注意第三轮集中猛冲，尽早准备回复。
天球仪守卫 wheel honey star 118 12 rise 星盘运转渐快，集中能量速战。
极夜吞光者 octo ash crown 122 11 blink 深潜后伤害高，提前考虑护盾道具。
天幕巡游者 horse plum antler 125 12 dash 扛住第一次突袭，再反击。
星门典狱官 knight sky star 130 11 parry 一攻一守，别让连续的反击磨光生命。
传奇司书 owl honey crown 134 12 eclipse 第三轮重击前力求完成一次奥义。
万卷星龙 dragon plum star 167 12 oracle 打断星陨靠联招；狂暴后优先保命。
终卷织梦者 phoenix sky crown 178 12 finale 观察星盾，破盾与联招轮流破解蓄力。`
  ];
  // [damage, block, optional interrupt]. An announced shield always protects
  // the *next* turn. A shield interrupt therefore always follows actual armour,
  // even across the half-HP transition. Fury uses the same move indices.
  function rhythm(a,b,z) {
    const X = a+3+z, G = b+4, D = a-3;
    return {
      ripple: ['三叠浪', [[a,0],[a-2,b],[a+3,0]]],
      shelter:['抱壳',   [[D,b+2],[a+1,0],[a,0]]],
      bloom:  ['开伞',   [[0,b+2],[a+2,0],[a+1,b-1]]],
      leap:   ['腾跃',   [[a+2,0],[0,b],[a,b-1]]],
      swipe:  ['探爪',   [[a+1,0],[D,b],[a,0],[a-2,b-1]]],
      rampart:['筑垒',   [[a-1,b-2],[D,b+2],[a+2,0]]],
      flutter:['翻页',   [[a,b-2],[D,0],[a+3,0],[a-1,b]]],
      dash:   ['突进',   [[a+3,0],[a-4,b],[a-1,0]]],
      pulse:  ['明灭',   [[0,b+1],[a+4,0]]],
      gale:   ['回风',   [[a-2,b],[a-1,0],[a+4,0]]],
      armor:  ['硬化',   [[a,0],[0,G],[a+3,0]]],
      twin:   ['双响',   [[a+1,0],[a+2,0],[0,b+2]]],
      blink:  ['隐匿',   [[a-1,0],[0,b],[a+4,0],[a,b-1]]],
      parry:  ['架势',   [[a-4,b+2],[a+2,0]]],
      rise:   ['攀升',   [[D,b-1],[a,0],[a+3,0]]],
      lull:   ['浅眠',   [[a,0],[0,b-1],[a+5,0],[a-1,0]]],
      bunker: ['壁垒',   [[D,b+2],[a-2,b],[a+2,0],[a,0]]],
      eclipse:['蚀影',   [[a,b-1],[D,b+2],[a+4,0]]],
      crush:  ['噬页',   [[a,0],[0,b],[X+2,0,'combo']]],
      mirror: ['林镜',   [[D,G],[X+2,0,'shield'],[a,0]]],
      tide:   ['回潮',   [[a-1,b],[a,0],[X+2,0,'combo'],[0,b]]],
      bastion:['漩涡',   [[a,0],[D,G],[X+2,0,'shield'],[a-2,b]]],
      forge:  ['炉心',   [[D,b],[a+1,0],[X+3,0,'combo'],[0,b+1]]],
      wing:   ['落羽',   [[a-2,G],[X+2,0,'shield'],[a,0],[D,b]]],
      glacier:['镜霜',   [[D,G+1],[X+3,0,'shield'],[0,b],[a+1,0]]],
      howl:   ['长夜',   [[a-2,b],[X+2,0,'combo'],[a+1,0],[D,b+2]]],
      oracle: ['星陨',   [[a,b],[D,b+2],[X+3,0,'combo'],[0,G],[a+2,0]]],
      finale: ['终卷',   [[D,G+1],[X+1,0,'shield'],[a,0],[X+2,0,'combo'],[0,b+2]]]
    };
  }
  const lockMoves = xs => Object.freeze(xs.map(Object.freeze));
  const monsters = Object.freeze(ledger.flatMap((chapter,zone)=>chapter.split('\n').map((row,i)=>{
    const [name,shape,color,crest,hpText,atkText,pattern,tip] = row.split(' ');
    const rank = i<18 ? 'normal' : i<23 ? 'elite' : 'boss';
    const boss = rank==='boss', elite = rank==='elite';
    const hp = Number(hpText), attack = Number(atkText);
    const id = zone===0 && i===0 ? 'slime' : 'echo-'+zone+'-'+String(i+1).padStart(2,'0');
    const block = 4+zone+(elite||boss?1:0);
    const [trait,seq] = rhythm(attack,block,zone)[pattern];
    const moves = lockMoves(seq);
    const coins = (boss ? 27 : elite ? 17 : 8) + zone*(boss ? 4 : elite ? 3 : 2) + (i===0 ? 2 : i%3);
    const description = trait+' · '+tip+(boss?' 半血后招式增强。':'');
    const foe = {id,name,zone,rank,hp,attack,reward:coins,coins,pattern,trait,tip,description,
      moves,elite,boss,shape,color,crest,index:i};
    if(boss) {
      foe.fury = lockMoves(moves.map(([a,b,c])=>[a?a+2:0,b?b+2:0,...(c?[c]:[])]));
    }
    return Object.freeze(foe);
  })));
  const registry = new Map(monsters.map(m=>[m.id,m]));
  const byId = id => registry.get(id);
  const list = (zone,rank) => monsters.filter(m=>(zone==null||m.zone===zone)&&(rank==null||m.rank===rank));
  const lookup = entry => byId(typeof entry==='string' ? entry : entry?.id);
  const dataUri = entry => {
    const s=render(entry);
    return s?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s):'';
  };

  // A miniature cut-paper theatre. All coordinates, body plans and jewellery are
  // drawn here. SVG has no external assets or per-document IDs; any number of
  // portraits (even identical creatures) can coexist on the battle/map screen.
  const swatches={
    aqua: ['#49dacf','#227caa','#b6fff4','#ff947a'],
    jade: ['#92df82','#299b83','#edffaf','#fc7657'],
    berry:['#f06076','#aa3573','#ffbd8c','#ffffba'],
    amber:['#ff9953','#d1494e','#fff099','#49e6dc'],
    plum: ['#b388ff','#6646ba','#f6d3ff','#ffec80'],
    honey:['#ffca62','#d88343','#fff3b3','#5cd7de'],
    sky:  ['#6ab0ff','#4352b6','#bdeeff','#ffe16e'],
    rose: ['#fb90c6','#b64ba8','#ffe0e8','#86fbe8'],
    peach:['#ffada2','#d95878','#fff2cd','#65d8e4'],
    ash:  ['#9b91af','#50426f','#e1e7ff','#ff993f'],
    snow: ['#dbfbff','#599acd','#ffffff','#9885ff']
  };
  const ink='#241b49',paper='#fff3d5',gold='#ffcf61',milk='#ffffff',peach='#ff9187';
  const p=(d,c=ink,w=3.4,line=ink)=>'<path d="'+d+'" fill="'+c+'" stroke="'+line+'" stroke-width="'+w+'"/>';
  const flat=(d,c)=>'<path d="'+d+'" fill="'+c+'" stroke="none"/>';
  const line=(d,c=ink,w=3.2)=>p(d,'none',w,c);
  const e=(x,y,rx,ry,c,w=0,k=ink)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+c+'" stroke="'+k+'" stroke-width="'+w+'"/>';
  const o=(x,y,r,c,w,k)=>e(x,y,r,r,c,w,k);
  const g=(transform,s)=>'<g transform="'+transform+'">'+s+'</g>';
  const at=(x,y,scale,s)=>g('translate('+x+' '+y+') scale('+scale+')',s);
  const pair=s=>s+g('translate(160 0) scale(-1 1)',s);
  const star=(x,y,r,c=gold)=>at(x,y,r/10,flat('M0-11 3-3 10 0 3 3 0 11-3 3-10 0-3-3Z',c));
  function render(entry){
    const m=lookup(entry);
    if (!m) return '';
    const {shape,crest,boss,elite,index,zone}=m;
    const [body,shade,light,accent]=swatches[m.color], trim=[gold,'#80faf1','#ffab52','#a8e9ff','#ffd775'][zone];
    const gem=(x,y,k,c=accent)=>at(x,y,k,p('M0-13 10 0 0 13-10 0Z',c,2.5)+flat('M0-10 1 0-7 0Z',milk));
    const eye=(x,y,r=1,glare=false)=>at(x,y,r,
      e(0,0,8,11,ink)+e(0,3,5,6,accent)+e(0,-1,4.5,6,ink)+o(-2,-5,2.7,milk)
      +(glare?line('M-10-12 8-6',ink,4):''));
    function face(x,y,size=1,mood=''){
      const stern = boss || elite || (index+zone)%4===2, shut=mood==='closed';
      let mask=shut?line('M-26 -2Q-20 6-13-2 M12-2Q19 6 25-2',ink,4):
        eye(-18,0,1,stern)+g('translate(18 0) scale(-1 1)',eye(0,0,1,stern));
      if(!stern)mask+=e(-26,11,6,3,peach)+e(26,11,6,3,peach);
      if(mood==='bird')mask+=p('M-9 6 0 1 10 6 0 15Z',gold,2.6);
      else if(mood==='snout')mask+=e(0,12,13,9,paper)+p('M-5 5Q0 3 5 5L0 10Z',ink,1.5)+line('M0 10Q-4 16-8 12M0 10Q4 16 8 12',ink,2.1);
      else if(mood==='fang')mask+=p('M-12 8Q0 13 12 8L7 18 3 12H-5L-8 18Z',paper,2);
      else mask+=line(stern?'M-6 13Q0 8 6 13':'M-6 10Q0 16 6 10',ink,2.6);
      if(crest==='glasses')mask+=e(-18,0,15,15,'none',3.6,gold)+e(18,0,15,15,'none',3.6,gold)+line('M-3 0H3',gold);
      return at(x,y,size,mask);
    }
    function orb(x,y,w,h,c=body,s=shade,l=light){
      return g('translate('+x+' '+y+') scale('+(w/40)+' '+(h/40)+')',
        o(0,0,40,c,3.6)+flat('M-36 11Q-4 46 32-5L36-14A38 38 0 0 1-36 11Z',s)
        +flat('M-29-19Q-7-45 18-29Q9-33-10-24Q-36-5-29-19Z',l)+o(-30,-8,2.6,l));
    }
    const feet=pair(e(53,132,15,8,shade,3.2)+line('M46 135V138M53 135V139',paper,2.4));
    const chest=orb(80,110,36,29)+e(79,117,23,16,paper)+gem(80,121,.65);
    const mantle=p('M55 82Q29 90 25 134L54 126L65 138H96L118 130L137 139Q133 96 105 82Z',shade)
      +pair(flat('M30 128 45 99 40 121 58 126 44 125Z',light))+chest;
    const paws=pair(e(47,116,10,13,body,3.1)+line('M41 120V123M47 121V125',light,2.2));
    const triangles=pair(p('M38 73Q26 58 30 21L66 51Z',shade)+flat('M39 58 36 33 56 51Z',accent));
    const wings=pair(p('M56 76Q30 47 5 54Q12 74 22 77L7 76Q12 93 33 99L18 103Q31 123 60 116Z',shade)
      +flat('M47 80Q25 61 13 60Q18 70 39 83L24 81 45 97Z',light)
      +line('M29 104L48 110M24 88L40 95',gold,2.7));
    const tuft=pair(p('M54 78Q34 69 22 51L20 76 9 72 23 94 14 98 47 111Z',body)+flat('M42 85 26 71 27 84 19 82 33 96Z',light));
    const sideTail=p('M90 111Q132 114 128 78Q160 88 145 118Q129 143 92 129Z',shade)+flat('M134 87Q150 95 145 110L138 104 127 108Z',paper);
    const mane=pair(p('M83 37 56 25 52 42 28 38 33 56 9 65 21 81 8 95 31 101 19 121 48 118 48 138 75 122Z',shade)
      +flat('M58 38 53 58 39 50 45 69 21 66 35 80 19 91 43 87 33 110 63 96Z',body));
    const feathers=pair(p('M64 89Q49 30 4 21Q4 48 22 67L6 60Q13 85 33 92L13 90Q25 124 65 119Z',shade)
      +flat('M10 30Q33 44 47 81Q23 62 10 30ZM16 72 46 90 26 85ZM25 98 50 104 39 108Z',light)
      +line('M22 39 48 73M39 102 49 108',gold,2.2));
    const shell=orb(101,85,48,50,shade,ink,body)+p('M82 65 104 52 129 64 134 92 110 108 84 93Z',body)
      +flat('M87 66 103 57 121 65 105 66 93 81Z',light)+line('M129 64 136 55M134 92 145 98M110 108 115 128',ink,3);
    function ornament(){
      switch(crest) {
        case 'sprout':return p('M0 4Q-25 5-32-19Q-3-18 0-1Q6-26 29-25Q29-5 0 4Z','#a0e86c')+line('M-20-11 0 3 19-16','#487660',2.8);
        case 'leaf':return p('M-20 5Q-10-22 23-24Q23 10-20 5Z','#8ce699')+line('M-21 7 14-16',ink,2.4);
        case 'petal':return [0,72,144,216,288].map(deg=>g('rotate('+deg+')',e(0,-10,8,13,'#ffb4d4',2))).join('')+o(0,0,8,gold,2.5);
        case 'feather':return p('M-8 5Q-10-18 23-28L21-12 12-13 18-7Q12 4-8 5Z',paper)+line('M-11 10 15-18',shade,2.5);
        case 'horn':return p('M-14 3Q-12-7 6-33Q16-16 13 4Z',gold)+flat('M-8 1 5-25 1-3Z',paper)+line('M-5-8 9-10',shade,2);
        case 'moon':return p('M9-22A18 18 0 1 0 16 7Q-10 9 9-22Z',gold)+star(9,-8,7,milk);
        case 'acorn':return p('M-16-7Q-15 7 0 12Q15 7 16-7Z','#ec975d')+p('M-21-6Q-16-22-2-20L2-27 8-24 6-19Q18-18 21-6Z','#9a6158')+flat('M-10-3H-5V4Z',paper);
        case 'flame':case 'ember':return p('M-14 6Q-22-3-14-18L-8-11Q1-22-1-34Q11-28 11-13L17-18Q22-4 13 6Z','#ff694e')+flat('M-8 5Q-10-2 0-16Q0-9 8-6L8 5Z',gold);
        case 'glasses':return gem(0,1,.65,gold);
        case 'antler':case 'coral':return [-1,1].map(k=>g('scale('+k+' 1)',line('M12 6Q39-1 33-32M31-11 49-21 51-35M32-19 19-23 16-32',ink,11)+line('M12 6Q39-1 33-32M31-11 49-21 51-35M32-19 19-23 16-32',crest==='coral'?peach:gold,6))).join('')+gem(0,0,.86);
        case 'crown':return p('M-24 5-30-22-13-12 0-31 14-12 30-22 23 5Z',gold)+flat('M-21-3H20V2H-21Z',paper)+gem(0,-10,.73);
        case 'fin':return p('M-19 4Q-12-24 23-25L12-12 21-10 9 7Z',accent)+line('M-8 1 9-16',paper,2);
        case 'pearl':case 'shell':return p('M-7 7Q-35-8-16-17Q-12-25-6-21Q0-29 8-21Q19-22 21-14Q33-3 8 7Z',peach)+line('M0 2V-18M-5 1-12-14M6 1 14-14',paper,2.6)+o(0,3,9,paper,2)+o(-3,0,3,milk);
        case 'sailor':return p('M-23 1-31-14Q0-32 31-14L23 1Z',paper)+p('M-24-5H24V6H-24Z',shade)+star(0,-6,10);
        case 'spiral':return o(0,-4,17,light,3)+line('M0-4Q-3 3-6-3Q-7-13 4-12Q15-9 11 0Q7 10-5 7',shade,4);
        case 'cog':return [0,45,90,135].map(n=>g('rotate('+n+')',p('M-5-20H5V20H-5Z',gold,1.9))).join('')+o(0,0,15,gold,2)+o(0,0,7,shade,2.5);
        case 'ore':case 'gem':return p('M-23 2-25-16-14-12 0-30 14-12 25-16 22 2Z',light)+gem(0,-9,1.16);
        case 'lamp':return p('M-18 6-14-12H14L18 6Z',gold)+p('M-20-13 0-25 20-13Z',shade)+o(0,-1,6,paper);
        case 'plume':return p('M-18 5Q-13-29 32-25L21-17 31-14Q16-3 8 7Z',accent)+line('M-12 1 12-16',paper,3);
        case 'snow':return [0,60,120].map(n=>g('rotate('+n+')',line('M0-20V20M-5-14 0-10 5-14M-5 14 0 10 5 14',ink,6)+line('M0-20V20M-5-14 0-10 5-14M-5 14 0 10 5 14',paper,3))).join('')+o(0,0,4,'#83dfff');
        case 'star':return p('M0-27 7-11 25-8 12 4 15 20 0 12-15 20-12 4-25-8-7-11Z',gold)+star(0,-4,11,milk);
      }
    }
    let figure='', hx=80, hy=47, hs=1;
    const badge=(x=80,y=116)=>gem(x,y,.85,trim);
    const disk=(x,y,w,h=30)=>orb(x,y,w,h)+face(x-3,y+4,w/48);
    const ears=pair(o(43,58,21,body,3.2)+o(42,57,12,accent));
    const snout=face(77,83,1.04,'snout');
    switch(shape){
      case 'drop':
        figure=p('M23 110Q31 95 33 79Q43 44 80 43Q125 41 133 91L145 112Q160 136 129 137H33Q5 137 23 110Z',body)
          +flat('M24 119Q81 141 132 100Q165 135 119 134H32Q18 134 24 119Z',shade)
          +flat('M43 75Q56 46 79 53L62 64Q41 87 43 75Z',light)+o(39,91,4,light)+face(74,94,1.16)+o(122,105,4,light)+o(128,115,2.5,light);
        hy=43;break;
      case 'snail':
        figure=orb(100,80,49,52)+line('M73 104Q63 51 105 52C146 53 145 113 107 111Q84 108 90 88Q98 68 113 83L110 91',shade,10)
          +line('M103 52Q129 51 133 74',light,4)+p('M16 126Q23 108 18 88Q10 55 45 55Q80 54 78 96Q78 124 137 118Q157 118 147 135H32Q10 138 16 126Z',accent)
          +line('M30 61 17 40M55 60 65 39',ink,5)+o(17,40,7,light,3)+o(65,39,7,light,3)+face(45,86,.82)+gem(101,86,.7);
        hx=100;hy=34;hs=.78;break;
      case 'mushroom':
        figure=feet+orb(80,101,39,40,paper,light,milk)+e(80,72,65,15,shade,3)
          +p('M14 74Q10 59 43 39Q88 13 118 42Q151 63 145 76Q86 63 14 74Z',body)
          +e(49,54,13,8,light)+o(85,46,7,paper)+e(116,57,10,6,light)+face(77,98,.93)+badge(80,127);hy=34;hs=.77;break;
      case 'frog':
        figure=pair(orb(39,115,25,21))+feet+chest+pair(o(50,68,26,body,3.6))
          +orb(80,89,58,33)+pair(o(51,68,18,paper,2.7)+eye(51,68,1.2))
          +line('M39 90Q69 115 112 90',ink,4)+pair(e(40,91,7,4,peach))+paws;hy=56;hs=.87;break;
      case 'cat':
        figure=sideTail+feet+chest+triangles+orb(80,80,48,39)+snout+pair(line('M43 87 20 82M43 94 23 100',paper,3.4))+paws;break;
      case 'beetle':
        figure=pair(line('M53 80 23 70 12 83M42 96H20L11 110M47 108 31 122 24 137',ink,7))
          +orb(80,94,53,48)+line('M80 106V140',ink,4)+pair(flat('M72 113 39 98 51 119 70 130Z',light))
          +p('M42 80Q35 32 80 47Q125 32 118 80L102 99H58Z',shade)+line('M54 71 69 79M104 71 89 79',paper,6)+badge();break;
      case 'book':
        figure=p('M16 43 74 53H88L141 32 145 126 89 140 67 137 18 125Z',shade)
          +p('M25 37Q51 26 80 50Q107 28 136 30V111Q108 104 80 127Q49 110 25 116Z',paper)
          +p('M26 66Q58 59 80 77Q105 56 135 57V99Q105 97 80 112Q55 99 26 104Z',body)
          +line('M80 50V76M80 110V126M36 49 61 53M99 50 123 44',shade,3)+face(78,81,1.17,'fang')+p('M94 116 111 109 114 149 105 143 97 150Z',accent,2.6);
        hy=48;hs=.9;break;
      case 'hare':
        figure=pair(p('M52 63C20 42 24-2 43 9Q60 16 70 57Z',body)+flat('M55 53Q29 25 39 17Q49 22 61 49Z',accent))
          +feet+chest+orb(80,84,46,37)+snout+paws;hy=51;hs=.8;break;
      case 'moth':
        figure=pair(p('M68 78Q-5-17 8 65Q11 90 32 93Q-12 140 46 136Q70 131 76 105Z',body)
          +flat('M18 42Q21 81 51 79ZM37 101Q13 130 46 128L66 99Z',shade)
          +o(31,69,9,light)+o(41,113,7,accent)+line('M72 65 56 29',ink,3)+o(56,29,5,gold,2))
          +orb(80,106,19,33,shade,ink,body)+disk(80,78,34,30)+badge();hy=49;hs=.78;break;
      case 'bird':case 'owl':
        figure=feet+(shape==='owl'?triangles:p('M69 50 28 22 42 57 17 55 47 75Z',shade))
          +orb(80,94,50,47)+e(80,109,32,26,paper)+pair(p('M42 76Q13 87 20 129Q48 119 54 102Z',shade)+line('M27 116 35 100',light,3))
          +pair(o(59,80,19,light,2.4))+face(78,80,1.08,'bird')+line('M67 112 77 118 89 111 M77 126 84 128 89 124',shade,3.4);break;
      case 'hedgehog':
        figure=p('M15 114 4 98 22 94 8 66 35 67 30 44 52 50 63 24 83 42 112 19 115 51 142 40 132 69 153 77 134 94 152 109 126 126H41Z',shade)
          +pair(flat('M31 74 42 80 35 95 22 78ZM46 58 58 65 48 74Z',light))
          +feet+orb(75,100,49,37)+e(69,98,38,28,paper)+face(68,96,.93,'snout');hx=74;hy=63;hs=.77;break;
      case 'axo':
        figure=pair(line('M38 78Q24 46 14 48M34 78 10 78M32 86 16 108',ink,18)+line('M38 78Q24 46 14 48M34 78 10 78M32 86 16 108',accent,11))
          +feet+chest+orb(80,81,52,36)+face(78,82,1.15)+paws;break;
      case 'ghost':
        figure=p('M29 132C48 110 8 50 72 40C132 29 106 109 151 100L129 131 110 124 85 144 70 130 48 144Z',body)
          +flat('M50 117Q100 129 109 66Q115 109 143 105L126 125 109 117 85 137 70 122 50 136Z',shade)
          +flat('M43 76Q44 50 72 47Q52 58 54 73Z',light)+face(73,79,.94,'fang')+paws+badge(75,113);hx=73;hy=41;hs=.92;break;
      case 'knight':
        figure=feet+mantle+pair(p('M53 90 29 95 17 123 47 126 61 115Z',body)+line('M25 116 48 119',gold,3))
          +p('M37 93V64L52 43H106L122 61V94L80 116Z',body)+p('M39 69 80 80 120 69 108 92 80 106 48 92Z',ink)
          +line('M52 81 65 85M106 81 92 85',light,5)+p('M80 45 69 72 80 100 91 72Z',gold)+badge(80,124);hy=42;break;
      case 'deer':case 'stag':
        figure=feet+(shape==='stag'?feathers+mantle:chest)
          +pair(p('M53 62 11 41Q14 79 50 77Z',body)+flat('M43 63 22 52 35 68Z',accent))
          +orb(80,81,42,40)+snout+pair(o(49,70,3,paper)+o(58,62,2,paper))+badge(80,124);hy=45;break;
      case 'serpent':
        figure=orb(89,123,57,19)+line('M57 125Q104 129 108 111Q114 95 80 94',ink,34)
          +line('M57 125Q104 129 108 111Q114 95 80 94',body,27)+line('M92 123 86 133M107 116 108 131',light,4)
          +p('M68 112Q36 109 31 78Q24 39 72 41Q124 37 121 74L105 100Z',shade)
          +orb(70,83,39,26)+face(68,80,.92,'fang')+line('M68 95 68 108 63 113M68 108 74 113',peach,3);hx=72;hy=43;break;
      case 'turtle':
        figure=feet+shell+e(83,123,62,10,paper,3)+orb(40,94,33,30)+face(36,96,.7)+gem(106,79,1);hx=101;hy=37;hs=.82;break;
      case 'golem':
        figure=feet+mantle+pair(p('M48 71 19 76 7 115 16 130H39L52 112Z',body)+flat('M17 118 24 81 31 88 25 119Z',light)+line('M10 110 44 115',ink,3.5))
          +p('M41 60 58 42H105L117 63 104 100 81 112 48 99Z',body)+flat('M45 61 61 44 98 45 70 52 60 66Z',light)
          +p('M53 68 82 77 107 68 101 89 81 98 58 90Z',shade)+line('M60 78 72 83M99 78 88 83',gold,5)+badge(80,124);hy=43;break;
      case 'fox':case 'wolf':case 'lion':
        figure=(shape==='lion'?mane:(shape==='wolf'?tuft+sideTail:sideTail+g('translate(160 0) scale(-1 1)',sideTail)))
          +feet+chest+(shape==='lion'?ears:triangles)+orb(80,81,44,37)
          +flat('M41 78Q68 87 80 99Q95 84 120 79Q108 116 80 116Q54 115 41 78Z',paper)
          +snout+badge(80,124);hy=44;hs=crest==='antler'?1:.91;break;
      case 'dragon':
        figure=wings+sideTail+feet+chest+tuft+pair(p('M45 67Q24 38 34 14L64 51Z',gold)+flat('M39 35 40 50 51 55Z',paper))
          +orb(80,77,42,37)+face(77,75,.98,'fang')+paws+badge(80,124);hy=43;break;
      case 'jelly':case 'octo':
        figure=pair(line('M50 86Q52 130 28 130Q8 130 22 111M68 95Q73 126 59 138',ink,18)+line('M50 86Q52 130 28 130Q8 130 22 111M68 95Q73 126 59 138',shade,11))
          +orb(80,81,51,42)+(shape==='jelly'?p('M26 81Q28 34 80 33Q131 30 134 80L117 72 104 82 85 74 68 82 47 73Z',light)+pair(o(56,57,7,body)):'')
          +face(79,shape==='jelly'?94:80,.97)+(shape==='octo'?e(79,101,9,7,light,2.5)+e(79,101,4,3,shade):'');
        hy=shape==='jelly'?36:43;hs=.8;break;
      case 'crab':
        figure=pair(line('M38 92 21 109 8 109M40 110 23 127 16 126M49 117 43 136 32 138',ink,6)
          +p('M35 92Q2 90 6 42L24 61 35 33Q57 53 40 78L55 101Z',shade)+flat('M14 61Q22 74 35 69Q26 87 14 61Z',light))
          +orb(80,95,48,36)+face(78,92,1.05)+badge(80,122);hy=62;break;
      case 'fish':case 'whale':
        figure=p('M108 84 149 52 142 92 154 118 109 103Z',shade)+line('M127 85 143 68M129 99 142 109',body,3)
          +orb(68,89,55,42)+flat('M18 99Q58 119 116 99Q101 130 67 128Q33 128 18 99Z',paper)
          +p('M91 98Q122 96 119 126Q98 124 91 98Z',shade)+face(55,86,.92)
          +(shape==='whale'?line('M43 111 47 119M58 115 61 123M73 115 75 123','#b3b4d9',3)+o(119,34,6,light,2)+o(130,22,3,light):'');
        hx=68;hy=49;break;
      case 'otter':case 'mouse':
        figure=(shape==='otter'?sideTail:line('M102 133Q151 133 140 90Q133 73 126 87',ink,5))
          +feet+chest+ears+orb(80,80,46,37)+e(78,90,33,20,paper)+snout+e(80,122,19,14,accent,3)+paws+badge(80,122);hy=45;hs=.86;break;
      case 'bell':
        figure=o(80,131,13,gold,3)+p('M32 111Q42 97 43 69Q44 40 80 40Q115 40 117 69Q118 97 129 111L135 119Q92 133 25 119Z',body)
          +flat('M53 72Q56 46 76 49Q62 54 62 72Z',light)+p('M32 106Q82 118 128 106L135 119Q92 133 25 119Z',shade)
          +line('M37 114Q80 125 122 114',gold,3.6)+face(76,79,.92)+badge();hy=42;break;
      case 'horse':
        figure=feathers+feet+chest+triangles+orb(80,82,38,44)+p('M40 78Q39 43 80 37Q125 39 127 86L101 61 72 79 79 58Z',shade)
          +face(76,88,.88,'snout')+badge(80,131);hy=41;hs=.84;break;
      case 'bat':
        figure=wings+triangles+orb(80,87,40,39)+face(78,82,.95,'fang')+badge()+pair(p('M55 114 57 137 69 120Z',body));hy=50;break;
      case 'wheel':
        figure=[0,45,90,135].map(n=>g('translate(80 90) rotate('+n+')',p('M-12-58H12V58H-12Z',shade))).join('')
          +o(80,90,52,body,4)+o(80,90,39,shade,3)+o(80,90,29,ink,3)+e(80,90,23,14,light)+e(80,90,7,13,accent,3)+o(76,85,3,milk)
          +pair(o(34,90,4,gold,2))+o(80,134,4,gold,2);hy=39;hs=.73;break;
      case 'phoenix':
        figure=feathers+pair(p('M76 98Q52 113 18 139L50 137 45 151 81 131Z',shade)+flat('M43 131 66 114 55 131Z',gold))
          +orb(80,103,28,38)+p('M43 68 28 37 64 52Q80 41 96 52L132 37 117 68Q126 102 80 114Q34 102 43 68Z',body)
          +pair(flat('M41 49 72 75 52 70Z',light))+face(79,80,.96,'bird')+badge(80,122);hy=48;break;
    }
    // Elites carry gilded bars. Guardians stand within an orbital seal; the
    // silhouette, not the hue alone, separates them at small portrait sizes.
    const seal = boss ? o(80,79,68,'none',2,gold)+o(80,79,61,'none',1.5,trim)+[0,45,90,135,180,225,270,315].map(n=>g('rotate('+n+' 80 79)',gem(80,12,.6,trim))).join('')
      : elite ? pair(line('M11 99 11 64 25 39M16 99V66L28 46',gold,2.4)+star(24,37,8,paper)) : '';
    const sparkle=star(18,32,5,light)+star(137,46,6,trim)+star(144,35,2.5,paper);
    return '<svg class="ccq-foe" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+m.name+'" viewBox="0 0 160 160" stroke-linecap="round" stroke-linejoin="round">'
      +e(80,140,53,7,'#241b4940')+seal+sparkle+figure+at(hx,hy,hs,ornament())+'</svg>';
  }
  return Object.freeze({monsters,zones,byId,list,render,dataUri});
});
