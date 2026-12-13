/* Little Fox Press — bespoke, offline vocabulary picture stories.
 * Scenes are conceptual memory cues, not literal translations. All paths here
 * are drawn for this project. No external fonts, atlases, symbols or SVG IDs.
 */
(() => {
  'use strict';
  const ink='#20334c',milk='#fff7df',gold='#ffbe44',red='#f56a53',leaf='#178973',
    mint='#8cd7ac',aqua='#56bbd0',blue='#3b659e',pink='#f69aae',plum='#7452a2',sand='#e8bd89';
  const p=(d,f='none',s=ink,w=3)=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
  const e=(x,y,rx,ry,f,s='none',w=3)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
  const c=(x,y,r,f,s='none',w=3)=>e(x,y,r,r,f,s,w);
  const r=(x,y,w,h,rx,f,s=ink,sw=3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" stroke="${s}" stroke-width="${sw}"/>`;
  const g=(x,y,k,b,angle=0,flip=1)=>`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${k*flip} ${k})">${b}</g>`;
  const rep=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const fruit=(f=red)=>p('M0-17Q-27-32-28-3C-29 13-15 32 0 24C14 32 29 13 28-3Q27-32 0-17Z',f)+p('M1-17Q-7-27-2-33')+p('M-2-26Q9-41 24-34Q17-19-2-26',leaf)+p('M-18-5Q-18-13-10-13','none',milk,4);
  const heart=(f=red)=>p('M0 26C-5 19-34 5-30-12C-27-27-8-26 0-13C8-26 27-27 30-12C34 5 5 19 0 26Z',f)+p('M-21-10Q-20-17-14-16','none',milk,3);
  const star=(f=gold)=>p('M0-36L11-13L36-11L17 7L23 32L0 19L-23 32L-17 7L-36-11L-11-13Z',f)+p('M-19-4L-6-5L0-19','none',milk,3);
  const glint=(f=milk)=>p('M0-9Q1 0 7 0Q1 1 0 9Q-1 1-7 0Q-1 0 0-9',f,'none');
  const eyes=(y=0)=>e(-12,y,3.1,4.5,ink)+e(12,y,3.1,4.5,ink)+c(-13,y-1.4,.85,milk)+c(11,y-1.4,.85,milk)
      +e(-20,y+7,4,2.3,pink)+e(20,y+7,4,2.3,pink);
  const kitten=(f=gold)=>p('M22 11C55-7 56 30 29 34L16 32',f)+p('M43 14l-4 8m-6-3l-3 7','none',ink,2)
      +p('M-18 0Q-40 41-14 39H18Q39 36 18 1Z',f)+e(0,25,14,13,milk)
      +p('M-30-13L-30-43L-13-31Q-2-34 14-31L30-43L30-13Q38 18 0 18Q-38 18-30-13Z',f)
      +p('M-25-24L-25-33L-17-28M25-24L25-33L17-28',pink,'none')
      +p('M-15 13Q-11-9 0-3Q11-9 15 13Q1 20-15 13',milk,'none')+eyes(-8)
      +p('M-3 0H3L0 3Z',ink,ink,1.5)+p('M0 3Q4 8 8 4M0 3Q-4 8-8 4M-24 1l-14-3M-23 6l-13 3M24 1l14-3M23 6l13 3','none',ink,1.9)
      +p('M-19 19Q0 26 18 19','none',red,5)+c(0,23,4.5,gold,ink,1.8)+e(-10,37,8.2,4,milk,ink,2)+e(10,37,8.2,4,milk,ink,2);
  const bird=(f=aqua)=>p('M-6 19v11m-5 0h10M9 19v11m-5 0h10','none',ink,3)
      +p('M-25 2L-42-6L-32 12Q-21 26 4 23Q30 21 24-4Q21-24 0-23Q-13-21-16-8Q-18-1-25 2',f)
      +p('M1 1Q-13 8-24 6Q-19 24 3 14Q9 9 1 1',milk,ink,2)
      +p('M22-8L37-2L23 3Z',gold)+c(12,-9,3.8,ink)+c(11,-10.5,1.1,milk)+e(12,-.5,4,2,pink)+p('M-3-23l-3-7m3 7l5-8');
  const person=(f=red,hair=ink)=>p('M-22 44Q-27 1 0 3Q27 1 22 44Z',f)
      +p('M-11 14l11 11l11-11',milk)+p('M-12 28v16m24-16v16','none',ink,2)+e(0,-12,29,31,hair,ink,3)
      +e(0,-8,25,24,'#ffd6b1',ink,2)+p('M-26-12Q-8-17-7-29Q4-13 28-13Q29-42 0-43Q-28-42-26-12',hair)
      +g(0,-5,.83,eyes())+p('M-5 3Q0 8 5 3','none',ink,2.4);
  const balloon=(f=red)=>p('M0 25q7 11 0 17t3 18','none',ink,2)+p('M-5 31L0 22L5 31Z',f)+e(0,-5,23,30,f,ink)+p('M-13-12Q-12-20-5-23','none',milk,4);
  const arrow=(len=65,f=ink)=>p(`M0 0H${len}m-12-11 12 11-12 11`,'none',milk,8)+p(`M0 0H${len}m-12-11 12 11-12 11`,'none',f,4);
  const tick=(f=leaf)=>c(0,0,26,f,ink)+p('M-13-1L-4 9L14-11','none',milk,5);
  const cross=()=>c(0,0,26,red,ink)+p('M-10-10L10 10M-10 10L10-10','none',milk,5);
  const qmark=()=>p('M-12-8C-13-28 16-26 13-9Q12-2 3 2Q0 4 0 9','none',ink,6)+c(0,20,3.5,ink);
  const plus=()=>p('M-12 0H12M0-12V12','none',ink,5);
  const eq=()=>p('M-12-6H12M-12 6H12','none',ink,5);
  const flower=(f=pink)=>p('M0 0V44M-1 30Q-19 33-21 18Q-4 15-1 30M1 36Q19 37 22 23Q4 22 1 36',mint)
      +rep(7,i=>g(0,0,1,e(0,-18,10,13,f,ink,2),i*360/7))+c(0,0,12,gold,ink)+c(-4,-1,1.8,ink)+c(4,-1,1.8,ink)+p('M-2 4q2 2 4 0','none',ink,1.5);
  const envelope=(f=milk)=>r(-44,-27,88,54,5,f)+p('M-43 24L-13 0M43 24L13 0')+p('M-42-24L-3 6Q0 9 3 6L42-24',sand)+g(0,3,.38,heart());
  const gift=(f=red)=>r(-35,-13,70,48,4,f)+p('M0-15C-28-10-32-32-17-32Q-6-31 0-15Q6-31 17-32C32-32 28-10 0-15Z',gold)
      +r(-40,-18,80,14,3,f)+r(-6,-18,12,53,1,gold)+p('M-31 3v19','none',milk,2);
  const box=()=>p('M-52-3L-31-29H30L52-3L37 39H-39Z',sand)+p('M-42-2L0 11L42-2V39L0 49L-42 39Z',gold)+p('M0 11V49M-42-2L-57 9L-13 21L0 11L13 21L57 9L42-2',sand);
  const book=(f=blue,mark=true)=>p('M-49-23L0-13L49-23V31L0 41L-49 31Z',f)
      +p('M-44-33Q-16-35 0-22Q16-35 44-33V23Q16 22 0 33Q-16 22-44 23Z',milk)
      +p('M0-21V32M-36-21L-10-14M-36-12L-10-5M-36-3L-10 4M-36 6L-15 11M9-14L36-21M9-5L36-12M9 4L36-3M9 13L24 9','none',ink,2)
      +(mark?p('M16-28L16 12L21 6L26 8L26-31Z',red,ink,1.8):'');
  const pencil=()=>p('M-9-38H9V30L0 46L-9 30Z',gold)+r(-9,-44,18,13,3,pink)+r(-9,-33,18,8,1,aqua)+p('M-9 30H9L0 46Z',milk)+p('M-4 39H4L0 46Z',ink,'none')+p('M-4-20V24','none',milk,3);
  const paper=(type='notes')=>r(-31,-43,62,86,4,milk)+p('M-21-30H10','none',red,4)
      +rep(4,i=>g(-20,-14+i*12,1,(type==='list'?r(0,-3.5,6,6,1,i<2?mint:milk,ink,1.5):'')+p(`M${type==='list'?11:0} 0H${i===3?27:39}`,'none',ink,2.5)));
  const clock=(h=1,m=0)=>c(0,0,39,red,ink)+c(0,0,32,milk,ink)
      +rep(12,i=>g(0,0,1,p('M0-25v3','none',ink,i%3?1.7:3),30*i))
      +g(0,0,1,p('M0 0V-15','none',ink,4),30*h)+g(0,0,1,p('M0 0V-21','none',ink,3),6*m)+c(0,0,3.5,red);
  const bulb=()=>p('M-12 19Q-13 13-23 2C-38-18-24-40 0-40C24-40 38-18 23 2Q13 13 12 19Z',gold)
      +p('M-4 21L-7-6L0 1L7-6L4 21')+r(-12,18,24,13,3,milk)+r(-7,31,14,4,2,ink)
      +p('M-17-12Q-17-23-9-26','none',milk,4)+p('M-41-5l-8 1M41-5l8 1M-35-29l-8-6M35-29l8-6','none',ink,3);
  const umbrella=()=>p('M1-46V30Q1 48 14 39Q17 36 17 31','none',ink,4)
      +p('M-62 1Q-48-42 0-42Q48-42 62 1Q48-10 31 1Q16-9 0 1Q-16-9-31 1Q-48-10-62 1Z',red)
      +p('M-31 1Q-26-28 0-42Q26-28 31 1Q16-9 0 1Q-16-9-31 1Z',gold)+c(0,-44,4,ink);
  const house=(f=red)=>r(-37,-18,74,59,3,milk)+r(18,-34,12,30,1,blue)+p('M-48-10L0-48L48-10L41-3L0-34L-41-3Z',f)
      +r(-10,8,21,33,9,leaf)+c(5,26,2,gold)+r(-29,1,12,16,1,aqua,ink,2)+r(18,1,12,16,1,aqua,ink,2)+c(0,-16,6.5,gold,ink,2);
  const cloud=(f=milk)=>p('M-39 8Q-50-4-31-12L-23-11C-24-34 12-36 14-17Q32-23 34-5Q46-5 39 8Z',f,'none');
  const pin=()=>p('M0 38C-9 25-29 4-29-10A29 29 0 0 1 29-10Q28 8 0 38Z',red)+c(0,-10,12,milk,ink);
  const key=()=>p('M-15-7A17 17 0 1 0-15 7H14V17H24V7H32V-7Z',gold)+c(-31,0,6,milk,ink,2);
  const magnify=()=>g(0,0,1,r(-5,18,10,31,4,red)+c(0,-10,29,ink)+c(0,-10,24,'#d9f2f4')+p('M-15-12q0-10 9-12','none',milk,4),-37);
  const shadow=(x,y,k=1)=>g(x,y,k,e(0,0,48,5,'#1e35492c'));
  const sun=(f=gold)=>rep(12,i=>g(0,0,1,p('M0-31V-40','none',f,5),30*i))+c(0,0,26,f,ink)
      +g(0,2,.72,eyes(-4))+p('M-6 4Q0 11 6 4','none',ink,2);
  const shell=(b,f=milk)=>p('M-36 23Q-48 20-48-6Q-47-39-4-39Q46-39 46-6Q46 22 13 23H-9L-28 36L-23 21Z',f)+g(0,-7,1,b);
  const ring=(x,y,k=1,f=red)=>g(x,y,k,`<ellipse rx="41" ry="43" stroke="${f}" fill="none" stroke-width="3.5" stroke-dasharray="7 6"/>`);
  const lozenge=(x,y,k)=>g(x,y,k,p('M0-11L8 0L0 11L-8 0Z',milk,'none'));
  const scenes=Object.create(null);
  const add=(keys,fn)=>{ for(const x of keys.split(' '))scenes[x]=fn; };
  // These short comic panels make the grammatical relationship visible.
  add('the',()=>g(125,113,.8,bird(blue))+g(275,113,.8,bird(leaf))+p('M182 0H218L249 147H151Z','#fff5bc8c','none')+ring(200,98,1.1)+g(200,100,1.15,bird(gold))+g(200,19,.62,arrow(41),90));
  add('to',()=>g(112,118,.8,kitten())+g(270,105,.95,house())+p('M137 91Q185 9 237 56','none',ink,2.5)+g(195,47,.65,envelope(),13)+g(215,43,.5,arrow(49),26));
  add('a',()=>shadow(200,145,1.5)+g(200,100,1.55,fruit())+g(250,55,.88,glint())+g(147,79,.65,glint())+g(134,120,.4,glint()));
  add('of part',()=>g(162,86,1,p('M0 0L44-21A49 49 0 1 1 0-49Z',gold)+p('M-38 8Q-30 39-5 37','none',milk,4))
      +g(197,70,1,p('M0 0L0-49A49 49 0 0 1 44-21Z',red))+p('M198 74l-25 10','none',ink,2.6)+g(258,115,.8,arrow(42),-120));
  add('and',()=>g(125,96,1.14,kitten())+g(202,94,1.2,plus())+g(274,99,1.35,bird(gold)));
  add('in inside',()=>g(200,93,1.33,box())+g(200,88,1.03,kitten(milk))+p('M144 91L200 108L256 91V141L200 155L144 141Z',gold)+p('M200 108V155M144 91L125 104L181 121L200 108L219 121L275 104L256 91',sand));
  add('it',()=>g(136,111,.98,person())+g(209,51,.72,shell(g(0,0,.68,star())))+g(268,115,1.03,star()));
  add('is',()=>g(133,98,1.05,fruit())+g(199,92,1.14,eq())+r(233,51,68,82,17,red)+g(267,92,.8,glint()));
  add('you',()=>g(136,102,1.08,person(aqua))+g(262,103,1.08,person(red,'#91503b'))+g(166,82,.92,arrow(69))+ring(262,103,1.2,leaf));
  add('are',()=>g(116,94,.86,flower())+g(161,95,.8,flower(gold))+g(201,97,.83,eq())+g(246,94,.85,heart())+g(286,94,.83,heart()));
  add('that far',()=>g(147,114,1.1,kitten())+g(273,48,.65,star())+g(185,95,.95,arrow(60),-28)+ring(273,48,.78));
  add('for given give',()=>g(130,104,.98,person(plum))+g(263,110,.87,bird(gold))+g(198,73,.94,gift())+g(174,120,.77,arrow(73)));
  add('on',()=>g(205,114,1.16,book())+g(208,63,1,bird(gold))+g(123,43,.6,arrow(64),60));
  const friends=()=>g(130,108,.86,person(plum))+g(267,110,.84,person(blue,'#9e5338'))+g(200,100,1.13,person());
  add('they them people',()=>friends()+g(198,27,.8,p('M-93 13V0H93V13M0 0V15')));
  add('with together',()=>g(168,120,.68,kitten())+g(233,122,.82,bird(blue))+g(200,80,1.5,umbrella()));
  add('not no never',()=>g(200,105,1.25,fruit())+c(200,92,60,'none',red,10)+p('M159 51L239 132','none',red,11));
  add('have has had own',()=>g(183,105,1.1,kitten())+g(237,102,1,key(),-25)+g(255,56,1,glint()));
  add('their our',()=>g(199,84,1.2,house(plum))+g(141,122,.65,person())+g(256,122,.65,person(blue))+g(148,73,.62,arrow(50),-44)+g(252,73,.62,arrow(50),-136));
  add('be been being become',()=>g(119,126,.47,flower(mint))+g(202,113,.76,flower(gold))+g(280,95,1.15,flower(red))+g(143,97,.5,arrow(56),-20)+g(224,75,.46,arrow(60),-20));
  add('more many much',()=>g(127,109,.98,fruit())+g(163,90,.73,arrow(48))+rep(3,i=>g(216+i*32,121,.64,fruit(i===1?gold:red)))+g(234,90,.62,fruit(red))+g(265,90,.62,fruit(gold))+g(247,62,.61,fruit(red)));
  add('as same similar',()=>g(132,103,1.1,kitten())+g(201,94,1,eq())+g(269,103,1.1,kitten(milk),0,-1));
  add('from',()=>g(130,102,1.05,house())+g(137,37,.55,pin())+g(176,91,.7,arrow(70))+g(263,100,.95,envelope(),13));
  add('can able ability',()=>g(192,108,1.1,kitten(milk))+g(195,52,.91,p('M-76 0H76','none',ink,6)+rep(2,i=>g(i?59:-59,0,1,r(-11,-21,22,42,5,blue)+r(-5,-26,10,52,5,leaf))))+g(280,51,.78,tick()));
  add('by next near',()=>g(227,89,1.29,house())+g(144,119,.74,bird(red))+p('M153 148H173','none',red,4));
  add('I me self',()=>g(200,99,1.17,person())+g(241,47,.88,arrow(53),133)+g(145,53,.61,star()));
  add('what questions question why',()=>g(147,106,1,kitten())+g(239,65,1.18,shell(qmark()))+g(272,116,.42,qmark(),16));
  add('this here',()=>g(153,110,1.10,person(leaf))+g(218,113,.86,fruit())+g(217,35,.65,arrow(45),90)+g(280,95,.52,fruit(gold)));
  add('but however',()=>g(142,88,1,sun())+g(259,77,1.04,cloud(blue))+rep(5,i=>g(229+i*15,101+i%2*8,1,p('M0 0L-8 15','none',blue,4)))+p('M210 30L190 144','none',ink,4));
  add('we us both',()=>g(168,109,.94,person())+g(230,109,.94,person(blue,'#85543e'))+g(198,43,.64,heart())+p('M124 139v12h152v-12','none',leaf,4));
  add('at place spot',()=>g(200,92,1.18,pin())+e(200,141,42,6,'none',red,3)+e(200,141,58,12,'none',red,1.6));
  add('or choices choice either',()=>g(120,84,.92,fruit())+g(279,80,.84,star())+g(199,133,.95,person(leaf))+g(180,100,.6,arrow(49),-150)+g(220,100,.61,arrow(50),-30));
  add('will future',()=>g(122,112,.88,person())+g(258,79,1.22,cloud())+g(251,59,.77,sun())+g(177,107,.94,arrow(59),-16));
  add('about around',()=>g(200,94,1.2,star())+p('M127 99A74 52 0 1 1 140 124L152 126M140 124L137 137','none',ink,4));
  add('do does done did doing',()=>g(167,92,1.25,paper('list'),-8)+g(240,89,1.1,pencil(),30)+g(261,122,.79,tick()));
  add('passage passages paragraph paragraphs',()=>g(199,97,1.25,book())+r(148,69,44,23,3,'#ffbc5066',red,2)+g(245,98,1,magnify()));
  add('an one single',()=>g(200,95,1.52,fruit(gold))+g(160,46,.57,star())+g(259,63,1.05,glint()));
  add('than greater higher',()=>g(131,89,1.29,flower())+p('M189 78L217 95L189 112','none',ink,5)+g(266,116,.62,flower(gold)));
  add('just only',()=>g(200,99,1.2,bird())+ring(200,99,1.36,red)+g(126,102,.5,bird('#acc2cf'))+g(277,104,.52,bird('#acc2cf')));
  add('your my his her its',()=>g(145,107,1,person())+g(258,108,.98,gift(leaf))+g(232,80,.67,arrow(63),178)+g(252,47,.47,star()));
  add('there',()=>g(261,74,.91,house())+g(264,25,.39,pin())+g(138,121,.78,kitten())+g(169,100,.81,arrow(63),-24));
  add('when time now times',()=>g(184,95,1.42,clock(10,10))+g(254,60,.62,shell(qmark())));
  add('based',()=>r(135,128,130,16,4,ink)+r(151,103,99,24,3,blue)+r(167,79,66,23,3,aqua)+g(200,49,.7,star()));
  add('section',()=>g(200,90,1.25,paper())+r(160,81,84,31,5,'#ffb93f66',red,3)+g(270,94,.65,arrow(36),180));
  add('may might possible',()=>g(140,75,.83,star())+g(258,76,.83,heart())+g(200,106,1.08,shell(qmark())));
  add('each every',()=>[red,gold,leaf].map((f,i)=>g(131+i*69,110,.84,fruit(f))+g(131+i*69,49,.56,tick())).join(''));
  add('who someone',()=>g(165,104,1,person(blue))+g(234,108,1,person(plum,'#9f533d'))+g(201,49,.72,shell(qmark())));
  add('some',()=>rep(5,i=>g(120+i*40,103,.72,fruit(i<2?red:'#a7c1bb')))+p('M103 137v8h74v-8','none',red,4));
  add('new',()=>g(200,97,1.28,gift(aqua))+rep(6,i=>g(200,95,1,g(0,-61,.86,glint(gold)),i*60)));
  add('how',()=>g(137,108,.92,person())+g(219,65,.88,shell(qmark()))+g(263,113,.6,bulb()));
  add('so because',()=>g(122,101,1.07,cloud(blue))+g(164,87,.94,arrow(58))+g(265,101,.96,umbrella()));
  add('if whether',()=>g(151,94,1.3,shell(qmark()))+g(201,87,.65,arrow(64),-28)+g(201,99,.65,arrow(64),29)+g(277,53,.8,tick())+g(277,129,.8,cross()));
  add('all everyone',()=>rep(3,i=>g(140+i*60,100,.84,bird([red,leaf,gold][i])))+e(197,98,105,53,'none',leaf,3.5)+g(271,58,.76,tick()));
  add('answer answers yes correct good',()=>g(154,109,.89,kitten())+g(238,71,1.19,shell(tick())));
  add('should required need',()=>g(182,101,1.15,paper('list'),-10)+g(238,95,1.15,tick())+g(276,49,.53,glint(gold)));
  add('through',()=>p('M119 145V101A81 81 0 0 1 281 101V145H247V103A47 47 0 0 0 153 103V145Z',sand)+g(162,114,1,arrow(79))+g(202,70,.66,bird()));
  add('also too',()=>g(131,98,.98,bird(leaf))+g(196,105,.85,bird(aqua))+g(230,66,.72,plus())+g(272,100,.9,bird(red)));
  add('most majority',()=>rep(5,i=>g(112+i*44,103,.8,fruit(i<4?red:gold)))+p('M96 138v8h170v-8','none',leaf,4));
  add('other others another different',()=>rep(3,i=>g(138+i*62,102,.94,i===2?star():fruit()))+g(267,37,.6,arrow(40),90));
  add('up rise high',()=>g(198,77,1.42,balloon())+g(261,117,.99,arrow(69),-90)+g(138,95,.63,balloon(gold)));
  add('letter message send receive',()=>g(204,92,1.5,envelope(),-9)+g(286,53,.55,heart())+p('M102 79h32M88 92h42M108 106h29','none',blue,3));
  add('like love favorite',()=>g(151,112,.98,kitten())+g(232,78,1.43,heart())+g(284,42,.47,heart(gold)));
  add('which choose select decide option options',()=>g(135,102,.9,fruit())+g(200,104,.86,star())+g(275,104,.88,heart())+g(200,48,.55,shell(qmark())));
  add('would want wish',()=>g(147,111,.92,kitten())+c(186,83,4,milk,ink,1.7)+g(236,63,1,shell(g(0,0,.8,fruit()))));
  add('out outside',()=>g(154,108,.89,box())+g(185,76,.8,arrow(53),-21)+g(257,99,1.04,kitten(milk)));
  add('these those',()=>rep(3,i=>g(141+i*59,107,.92,fruit([red,gold,leaf][i])))+p('M115 69V50H284V69M200 51V32','none',ink,4));
  add('directions direction way',()=>p('M200 39v113','none',ink,9)+p('M126 42H232L254 62L232 82H126Z',gold)+p('M271 91H168L147 110L168 129H271Z',aqua)+g(166,61,.64,arrow(70))+g(237,110,.64,arrow(70),180));
  add('best first success successful achievements',()=>r(140,113,40,31,3,aqua)+r(180,86,40,58,3,gold)+r(220,122,40,22,3,red)+g(200,55,.92,star()));
  add('even',()=>p('M200 75V130M168 136H232','none',ink,5)+p('M118 62H282M143 62L114 111H172L143 62M257 62L227 111H287L257 62')+g(141,97,.5,fruit())+g(257,97,.5,fruit(gold))+c(200,65,10,ink));
  add('once',()=>g(176,99,1.15,clock(1))+g(242,59,.67,tick()));
  add('into enter',()=>g(242,112,.88,box())+g(137,67,.8,bird(gold))+g(171,67,.8,arrow(64),17));
  add('over',()=>g(200,115,.9,house())+p('M103 76Q200-21 297 76','none',leaf,3)+g(205,40,.81,bird()));
  add('sheet paper',()=>g(197,91,1.3,r(-34,-43,68,86,5,milk)+p('M34 21H15V43Z',sand),-11)+g(266,100,.79,pencil(),29));
  add('think thought thinking idea ideas mind',()=>g(157,113,.91,person(leaf))+g(242,69,1.08,bulb())+c(196,90,4,milk));
  add('use using write writing written',()=>g(189,94,1.2,paper(),-7)+g(244,80,1.15,pencil(),34));
  add('corresponding',()=>g(138,65,.6,star())+g(138,124,.6,heart())+g(265,65,.6,heart())+g(265,124,.6,star())+p('M164 65L240 124M164 124L240 65','none',ink,3));
  add('minutes hour hours',()=>g(201,91,1.43,clock(3,40))+g(283,92,.6,arrow(48),180));
  add('years year month months days week weeks today',()=>r(145,42,110,103,8,milk)+r(145,42,110,25,5,red)+rep(2,i=>r(166+i*58,32,9,20,4,gold))+rep(12,i=>r(158+i%4*23,78+Math.floor(i/4)*20,13,11,3,i===6?red:'#b9d8d1','none')));
  add('making make made create created creating',()=>g(129,103,.8,bulb())+g(176,101,.78,arrow(61))+g(264,98,.97,house()));
  add('line',()=>p('M102 99H298','none',ink,6)+c(104,99,8,red,ink)+c(296,99,8,gold,ink)+g(210,81,.8,pencil(),60));
  add('words word language',()=>g(159,99,1.12,book())+g(249,68,.89,shell(p('M-19-7H19M-19 2H8','none',ink,4))));
  add('mark marked marking check',()=>g(180,93,1.22,paper('list'),-5)+g(230,92,1.2,tick())+g(272,59,.74,pencil(),34));
  add('learned learning study studies education reading book',()=>g(200,82,.97,kitten(milk))+g(198,118,1.19,book(red))+g(266,54,.54,bulb()));
  // Four starter words have distinct silhouettes and palettes at thumbnail size.
  const lamp=()=>p('M-21-17L-9-40H10L24-17Z',gold)
    +p('M2-17V36M-14 36H17','none',ink,5)+p('M-23-17H25','none',red,5);
  add('read',()=>p('M62 15Q109 3 145 27L195 139H16Z','#ffdd8640','none')
    +g(124,81,1.48,lamp())+g(231,79,1.12,bird(blue))
    +g(238,118,1.08,book(plum))+g(306,48,.81,glint(gold))+g(331,70,.52,glint(milk)));
  const bound=(f)=>r(-51,-10,103,24,5,f)+r(-43,-5,84,14,2,milk,ink,2)+p('M-37 0H34M-37 5H31','none',sand,2)
    +p('M31-5v18l6-4 6 4V-5Z',red,ink,1.5);
  add('books',()=>p('M91 120Q200 11 311 120','none','#e9b35e68',7)+shadow(201,147,1.8)
    +g(202,129,1.38,bound(plum),-2)+g(190,104,1.31,bound(leaf),4)+g(208,74,1.14,bound(red),-11)
    +g(149,56,.86,glint(gold))+g(273,45,1.1,glint(gold)));
  add('learn',()=>p('M119 141H280L299 116H107Z','#acc4da',ink,3)
    +g(156,91,1.07,person(aqua))+g(240,79,1.26,bulb())
    +g(205,31,.72,glint(mint))+g(286,42,.63,glint(gold))+g(211,120,.55,pencil(),58));
  add('english',()=>shadow(204,147,1.6)+c(202,89,54,'#93d9ef',ink,4)
    +e(202,89,26,54,'none',blue,2.8)+p('M149 89H255M156 63Q202 76 247 63M156 115Q202 102 247 115','none',blue,2.8)
    +g(118,65,.91,shell('<text text-anchor="middle" y="7" font-family="system-ui,sans-serif" font-weight="800" font-size="23" fill="#20334c">Hi!</text>','#ffe4f3'))
    +g(285,113,.9,shell('<text text-anchor="middle" y="7" font-family="system-ui,sans-serif" font-weight="800" font-size="23" fill="#20334c">ABC</text>',milk)));

  // The same lesson in three entry decks gets language-specific scenery.
  const hill=(k,col)=>g(k,0,1,p('M-92 148L-8 36Q0 25 8 36L92 148Z',col)+p('M-32 68L-8 36Q0 25 8 36L31 68L12 59L5 71L-8 59L-16 68Z',milk,ink,2));
  const pine=(f=leaf)=>r(-4,0,8,42,1,sand)+p('M0-45L-23-9H-13L-30 14H-19L-36 32H36L19 14H30L13-9H23Z',f,ink,2.5);
  const dawn=(f)=>c(200,96,53,f)+p('M77 125Q139 76 229 121Q267 78 325 125L329 156H75Z',leaf,'none')+p('M75 131Q156 85 255 141Q276 124 328 130L328 154H75Z',mint,'none');
  const mist=(f)=>p('M107 93Q127 78 138 92Q151 107 170 92T210 92Q234 105 250 92Q276 73 295 92M138 116Q151 129 169 116T207 116Q230 131 245 116','none',f,4);
  const flying=(col=milk)=>p('M-60 1L-15-7L7-40H18L8-6L41-5L55-17H62L55 0L62 17H55L41 6L8 6L18 42H7L-15 9L-60 3Z',col)+c(-22,2,3,red)+c(-33,2,3,red);
  const rail=()=>r(-38,-46,76,84,17,milk)+r(-31,-26,62,30,8,blue)+p('M0-26V5M-38 11H38','none',ink,3)+r(-20,-39,40,8,3,gold,ink,2)+c(-20,24,6,red,ink,2)+c(20,24,6,red,ink,2)+p('M-21 38L-31 48M21 38L31 48','none',ink,4);
  const stems=(f)=>p('M-7 8Q-22-15 5-19Q31-22 34-32Q35 11 8 12Q-8 14-7 8',f)+p('M-24 23L20-12','none',ink,2);
  const vista=(n)=>rep(4,i=>g(125+i*54,103+i%2*13,.86+.1*(i%3),pine([leaf,mint,blue,leaf][(n+i)%4])));
  const burst=f=>rep(10,i=>g(0,0,1,p('M0-11V-26','none',f,4)+c(0,-34,3,f),36*i))+c(0,0,5,gold);
  add('ja/水 es/agua fr/eau water',()=>g(200,89,1.08,p('M0-54C-13-31-52 9-29 36Q0 66 29 36C52 9 13-31 0-54Z',aqua)+p('M-23 5Q-31 23-15 31','none',milk,5)+eyes(7)+p('M-3 14Q0 18 3 14'))+e(200,145,59,6,'none',blue,2.7));
  add('ja/猫 es/gato fr/chat pet animal',()=>shadow(201,150,1.6)+g(202,96,1.3,kitten())+g(141,103,.58,heart())+g(258,68,.68,star()));
  add('ja/人 person human man',()=>g(200,90,1.4,person(aqua))+g(137,65,1.04,glint())+g(269,100,.9,glint()));
  add('ja/朝 es/amanecer fr/aurore morning early day',()=>dawn(gold)+g(126,60,.86,cloud())+g(265,93,.53,bird(red)));
  add('ja/山 highland',()=>hill(235,blue)+hill(155,leaf)+g(251,121,.7,pine())+g(126,130,.49,pine(mint)));
  add('ja/電車 es/tren fr/train',()=>p('M138 154L195 94M263 154L205 94','none',ink,5)+g(200,89,1.16,rail())+g(120,96,.6,pine())+g(277,85,.68,pine(mint)));
  add('ja/切符 es/billete fr/billet',()=>g(202,93,1.36,r(-57,-30,114,60,6,milk)+r(-57,-29,30,58,5,gold)+p('M-26-25V-16M-26-10V-1M-26 5V14M-26 20V27')+g(1,2,.5,star())+rep(6,i=>r(27+i*4,-16,2,32,0,ink,'none')),-13));
  add('ja/駅 es/estación fr/gare',()=>r(101,52,198,10,2,leaf)+r(110,105,180,33,3,blue)+rep(4,i=>r(118+i*48,63,6,42,0,milk))+g(197,92,.93,rail())+g(271,45,.47,clock(3,5)));
  add('ja/地図 es/mapa fr/carte world travel',()=>g(200,103,1.3,p('M-58-19L-22-35L19-20L58-35V19L19 35L-22 20L-58 35Z',mint)+p('M-58 6L-22-20L19 4L58-15','none',milk,10)+p('M-22-35V20M19-20V35','none',ink,2)+g(5,-15,.67,pin())));
  add('ja/空港 es/aeropuerto fr/aéroport',()=>g(194,72,1.24,flying(),160)+p('M244 129L253 83H271L280 129Z',milk)+r(242,75,40,17,4,blue)+r(130,129,164,14,5,leaf)+g(120,104,.64,cloud()));
  add('ja/図書館 es/biblioteca fr/bibliothèque knowledge',()=>r(116,44,168,92,5,sand)+rep(10,i=>r(126+i*15,62+(i%3)*4,13,62-(i%3)*4,3,[leaf,red,blue,gold][i%4],ink,2))+g(201,116,.9,book()));
  add('ja/教室 es/aula fr/classe class school student students teacher teachers teaching',()=>r(118,34,164,84,4,leaf)+p('M143 61H199M143 79H176','none',milk,4)+g(242,78,.56,star())+g(152,126,.65,person())+g(247,126,.65,person(blue)));
  add('ja/鉛筆 es/lápiz fr/crayon',()=>g(200,91,1.56,pencil(),40)+p('M102 145H153','none',ink,4)+g(256,114,.7,star()));
  add('ja/辞書 es/libro fr/livre',()=>g(200,88,1.45,book(plum))+g(126,48,.58,bird(red)));
  add('ja/宿題 es/cuaderno fr/cahier homework notes',()=>g(192,93,1.19,paper('list'),-10)+g(250,92,1,pencil(),28));
  add('ja/花火',()=>g(157,82,1.17,burst(red))+g(244,62,.86,burst(gold))+g(252,122,.55,burst(plum))+g(200,135,.39,burst(leaf)));
  add('ja/木漏れ日 nature plant environment',()=>g(173,98,1.25,stems(leaf),-12)+g(223,131,1.1,stems(mint),50)+g(245,46,.77,sun())+g(145,45,.97,glint()));
  add('ja/夕焼け',()=>dawn(red)+g(140,83,.8,cloud(gold))+g(265,60,.65,cloud(gold))+p('M174 61q5-10 12 0q6-10 12 0','none',ink,2));
  add('ja/雪景色 weather winter',()=>hill(203,blue)+g(142,108,1,pine(mint))+g(257,111,.8,pine(leaf))+rep(10,i=>c(107+i*23,28+i*37%84,4,milk)));
  add('ja/星空 night space',()=>r(94,22,212,127,24,ink,'none')+c(168,80,37,milk)+c(185,66,36,ink)+g(246,57,.52,star())+rep(10,i=>g(112+i*19,35+i*37%94,.62,glint())));
  add('es/pan fr/pain food eating eat meals',()=>e(201,141,76,8,sand)+g(200,99,1.19,p('M-55 30Q-70-6-44-26Q-16-43 25-35Q64-27 57 12L52 30Z',gold)+p('M-28-28Q-39-19-41-7M0-34Q-10-21-12-7M24-30Q17-19 16-9','none',milk,6)+p('M-42 16H42','none','#dd7d33',5),-8));
  add('es/casa fr/maison home house homes building',()=>g(193,87,1.36,house())+g(263,110,.86,pine())+g(123,124,.5,flower()));
  add('es/sol fr/soleil hot summer light',()=>g(192,82,1.47,sun())+g(253,122,1.24,cloud()));
  add('es/brisa fr/brise air',()=>p('M96 82H228A18 18 0 1 0 211 61M115 99H272A14 14 0 1 0 257 115M143 119H199','none',blue,4)+g(149,53,.74,stems(leaf),18)+g(221,129,.55,stems(mint),39));
  add('es/arcoíris fr/arc-en-ciel',()=>[red,gold,leaf,aqua,plum].map((f,i)=>p(`M${110+i*11} 121A${90-i*11} ${90-i*11} 0 0 1 ${290-i*11} 121`,'none',f,12)).join('')+g(125,130,.9,cloud())+g(276,125,.96,cloud()));
  add('es/bosque fr/forêt land',({seed})=>vista(seed)+g(134,55,.67,bird(gold)));
  add('es/estrella fr/étoile',()=>g(205,89,1.6,star())+g(202,84,1,eyes())+p('M197 95Q202 99 207 95')+g(133,54,.57,star())+g(269,117,.47,star(milk)));
  add('phone call',()=>g(168,97,1.21,r(-23,-43,46,86,8,ink)+r(-19,-34,38,64,4,aqua)+c(0,36,2.5,milk),-10)+g(235,65,.92,shell(g(0,0,.68,heart()))));
  add('fruit healthy health',()=>g(171,104,1.31,fruit())+g(243,98,1,fruit(gold))+g(220,52,.61,heart()));
  add('family parents children kids child friend friends team group groups',()=>friends()+g(199,37,.57,heart()));
  add('key',()=>g(193,101,1.75,key(),-22)+g(263,51,1.05,glint()));
  add('heart',()=>g(200,96,1.89,heart())+p('M101 94H168L179 79L191 112L210 68L220 94H297','none',milk,4));
  add('money buy cost costs price pay paid income prices value',()=>rep(5,i=>e(179,130-i*10,46,11,gold,ink,2.5))+g(236,84,1,c(0,0,34,gold,ink)+c(0,0,26,'none',milk,2)+g(0,0,.55,star(milk))));
  add('find found search looking look see eye focus',()=>g(180,92,1.36,magnify())+g(233,90,.63,bird())+g(256,58,.81,glint()));
  add('energy power',()=>c(200,91,55,ink)+p('M212 39L165 98H193L181 141L235 80L206 81Z',gold,milk,3)+g(122,60,.8,glint())+g(264,125,.81,glint()));
  add('computer internet online digital website technology',()=>r(133,42,132,81,6,ink)+r(141,50,116,65,3,aqua)+p('M132 124H265L285 143H111Z',milk)+g(200,82,.7,star()));
  add('fish',()=>p('M142 92Q193 23 249 91L290 63V126L249 99Q192 160 142 92Z',gold)+p('M188 66Q204 92 188 120M219 85L234 95L219 103Z',red)+c(167,88,5,ink)+c(130,76,7,'none',blue,3)+c(115,52,11,'none',blue,3));
  add('science scientific research scientists researchers',()=>p('M181 39H219M186 40V77L149 130Q145 144 160 144H240Q255 144 251 130L214 77V40',milk)+p('M172 110Q190 90 210 106L229 106L246 135Q247 139 237 139H163Q151 139 155 135Z',aqua,'none')+c(183,120,4,milk)+c(211,116,5,milk)+c(235,77,9,mint,ink,2)+c(249,51,5,leaf));
  add('listen listening hear heard sounds sound music',()=>p('M152 93C158 17 242 17 248 93','none',ink,9)+r(136,83,28,51,12,red)+r(236,83,28,51,12,red)+g(198,104,1,p('M-4 13V-21L24-27V3','none',ink,5)+e(-12,15,9,6,ink)+e(16,5,9,6,ink)));
  add('bookcase list',()=>g(200,96,1.29,paper('list'))+g(264,100,.81,pencil(),32));
  add('tree growth grow growing',()=>g(200,90,1.39,pine())+g(141,120,.64,pine(mint))+g(263,124,.53,pine(blue)));
  add('between',()=>g(132,111,.91,bird())+g(267,111,.91,bird(gold))+g(200,111,.91,kitten())+g(200,26,.67,arrow(48),90));
  add('down lower',()=>g(145,59,1.06,balloon())+g(240,49,1.2,arrow(75),90)+g(199,103,.86,balloon(leaf)));
  const colors=[
    ['#bae3ed','#98cfc5','#4faea0','#22867a'],['#ffd6b3','#f3b192','#d77b70','#a95160'],
    ['#d5d5f7','#b8adf5','#9487d9','#665baf'],['#f8e3a2','#eed27c','#98be82','#51927c'],
    ['#ffcdd6','#f8add6','#da87af','#a4608b'],['#d2f0d7','#addfd0','#73bfd1','#4a879e']
  ];
  function picture(entry,variant=0){
    const keyID=entry.key,scene=scenes[keyID];
    if(!Object.hasOwn(scenes,keyID))return null;
    let seed=5381;
    for(const ch of keyID)seed=(Math.imul(seed,33)^ch.codePointAt(0))>>>0;
    const step=Number.isSafeInteger(variant)&&variant>=0?variant:0;
    const [sky,far,near,ground]=colors[(seed+step)%colors.length];
    const offset=(seed%13)-6,tilt=(seed%7)-3;
    const n=seed%5;
    const side=step%2?1:-1;
    const scenery=r(0,0,400,180,0,sky,'none')
      +g(200,0,1,c(-128+offset,37+n*5,19+n*2,'#fff4c7')
      +g(-84,54-n*3,.59,cloud('#fff6e6db'))+g(116+offset,33+n*3,.88,cloud('#fff6e6db'))
      +p(`M-200 ${88+offset}Q-150 56-81 108T78 114Q157 ${45+offset} 200 86V180H-200Z`,far,'none')
      +p(`M-200 ${132+offset}Q-145 95-57 128T84 125Q145 82 200 110V180H-200Z`,near,'none')
      +p(`M-200 133Q-81 ${150-offset} -5 145T200 136V180H-200Z`,ground,'none'),0,side)
      +rep(4,i=>g(18+i*97+(seed>>i&15),157+(seed>>(3*i)&13),.52+i*.018,p('M0 0l-8-6M0 0l5-11M0 0l12-2','none',milk,2.8)))
      +rep(5,i=>g(i%2?313+(seed>>>i)%72:17+(seed>>>(i+2))%65,30+((seed>>>(i*5))+i*19)%86,.56+(i%3)*.13,glint()));
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 400 180');
    svg.setAttribute('preserveAspectRatio','xMidYMid slice');
    svg.setAttribute('width','100%');
    svg.setAttribute('height','100%');
    svg.setAttribute('role','img');
    svg.setAttribute('aria-label',entry.word+' · 记忆插画');
    svg.setAttribute('stroke-linecap','round');
    svg.setAttribute('stroke-linejoin','round');
    svg.style.cssText='display:block;position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    svg.innerHTML=scenery+g(200+offset,91,step%2?.96:1,g(-200,-90,1,scene({seed})),tilt);
    return svg;
  }
  picture.keys=Object.freeze(Object.keys(scenes));
  globalThis.ChaiciFeaturedArt=picture;
})();
