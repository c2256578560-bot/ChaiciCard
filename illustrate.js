// A separate stable seed per vocabulary item keeps the illustration consistent across views.
const wordArt = (() => {
  const palettes = [
    ['#14293d','#275e65','#59ad96','#f4db92','#ff805b'],
    ['#20173e','#5546a4','#a693e7','#ffddd3','#ff817d'],
    ['#182458','#165fc5','#72d4e1','#fff1d7','#ffa71d'],
    ['#361840','#9a3761','#fa837d','#ffe1a9','#ffba32'],
    ['#142c36','#30534c','#a6bc70','#f7e8c7','#e75e3b'],
    ['#241a50','#354e9e','#e599ce','#ffedce','#ff7249'],
    ['#252545','#75434a','#d28452','#ffe8b9','#e3ba6e']
  ];
  const TAU=Math.PI*2;
  const versions=new Map();
  const keyFor=entry=>'chaici-art-v1:'+entry.key;
  function version(entry){
    if(!versions.has(entry.key)){
      let saved=0;
      try{saved=Number(localStorage.getItem(keyFor(entry)))||0;}catch{}
      versions.set(entry.key,saved);
    }
    return versions.get(entry.key);
  }
  function hash(text){
    let value=2166136261;
    for(const char of text)value=Math.imul(value^char.codePointAt(0),16777619);
    return value>>>0;
  }
  function paint(canvas,entry){
    const variant=version(entry);
    const base=hash(entry.key);
    let seed=hash(entry.key+'|'+variant);
    function random(){
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      return seed/4294967296;
    }
    const range=(a,b)=>a+random()*(b-a);
    const [ink,mid,soft,cream,accent]=palettes[Math.floor(random()*palettes.length)];
    const ctx=canvas.getContext('2d');
    canvas.width=800;canvas.height=360;
    ctx.scale(2,2);
    function gradient(y1,y2,...colors){
      const g=ctx.createLinearGradient(0,y1,0,y2);
      colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
      return g;
    }
    function box(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
    function disk(x,y,r,color){
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
    }
    function line(points,color,width=1){
      ctx.beginPath();ctx.moveTo(...points[0]);
      for(const point of points.slice(1))ctx.lineTo(...point);
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
    }
    function shape(points,color){
      ctx.beginPath();ctx.moveTo(...points[0]);
      for(const point of points.slice(1))ctx.lineTo(...point);
      ctx.closePath();ctx.fillStyle=color;ctx.fill();
    }
    function stars(n){
      for(let i=0;i<n;i++)disk(random()*400,random()*180,range(.25,1.1),cream);
    }
    function ridges(rough){
      box(0,0,400,180,gradient(0,160,soft,cream));
      disk(range(95,305),range(39,79),range(22,43),accent);
      [soft,mid,ink].forEach((color,i)=>{
        const pts=[[0,180]],phase=random()*TAU;
        let offset=0;
        for(let x=0;x<=400;x+=4){
          offset=offset*.8+range(-4,4);
          const y=89+i*31+19*Math.sin(x/49+phase)+10*Math.cos(x/27+phase)+(rough?offset:0);
          pts.push([x,y]);
          if(rough&&i===2&&random()<.48){
            const h=range(8,31);
            shape([[x-5,y+5],[x,y-h],[x+5,y+5]],ink);
          }
        }
        shape([...pts,[400,180]],color);
        if(!rough)line(pts.slice(1),cream,1.3);
      });
      for(let i=0;i<6;i++){
        const x=range(90,310),y=range(20,62);
        line([[x-4,y-2],[x,y],[x+5,y-3]],ink,.9);
      }
    }
    function planet(){
      box(0,0,400,180,gradient(0,180,ink,mid));stars(93);
      const x=range(160,240),r=range(39,65);
      ctx.translate(x,91);ctx.rotate(range(-.44,.44));
      disk(0,0,r,gradient(-r,r,cream,accent,mid));
      ctx.save();ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.clip();
      for(let i=0;i<20;i++)box(-r,range(-r,r),2*r,range(1,6),random()<.5?'#ffffff28':'#1915382b');
      ctx.restore();
      for(let i=0;i<5;i++){
        ctx.beginPath();ctx.ellipse(0,0,r*1.8+i*4,14+i*2,0,-.57,Math.PI+.57);
        ctx.strokeStyle=i%2?soft:cream;ctx.lineWidth=i===2?3:.85;ctx.stroke();
      }
      disk(-108,-55,10,soft);disk(110,48,5,cream);
    }
    function botanical(){
      box(0,0,400,180,cream);
      for(let i=0;i<22;i++){
        const x=range(12,388),y=range(23,174),r=range(11,34),count=5+Math.floor(random()*7);
        ctx.save();ctx.translate(x,y);ctx.rotate(random()*TAU);
        const color=[soft,mid,accent,ink][i%4];
        for(let j=0;j<count;j++){
          ctx.rotate(TAU/count);ctx.beginPath();ctx.ellipse(0,-r*.58,r*.23,r*.56,0,0,TAU);
          ctx.fillStyle=color;ctx.fill();
        }
        disk(0,0,r*.29,i%2?cream:accent);ctx.restore();
      }
    }
    function skyline(){
      box(0,0,400,180,gradient(0,151,ink,soft,accent));stars(52);
      const x=range(90,310);disk(x,45,24,cream);disk(x+9,37,22,ink);
      for(const color of [mid,ink]){
        for(let left=-8;left<400;){
          const width=range(15,40),top=range(45,120)+(color===ink?33:0);
          box(left,top,width,180-top,color);
          if(random()<.45)box(left+width/2,top-14,1,14,color);
          for(let y=top+6;y<180;y+=8)for(let j=left+4;j<left+width-3;j+=6){
            if(random()<.42)box(j,y,2.6,3,random()<.6?cream:accent);
          }
          left+=width+1;
        }
      }
    }
    function sea(){
      box(0,0,400,180,gradient(0,94,soft,cream));
      const sun=range(90,310);
      disk(sun,75,32,accent);
      box(0,94,400,86,gradient(94,180,soft,mid,ink));
      for(let i=0;i<130;i++){
        const y=range(95,180),x=random()*400;
        box(x,y,range(2,22),range(.4,1.5),Math.abs(x-sun)<22?cream:'#ffffff45');
      }
      const x=range(145,255),y=range(119,152),h=range(45,83);
      shape([[x-28,y],[x+28,y],[x+18,y+8],[x-18,y+8]],ink);
      shape([[x-2,y-5],[x-2,y-h],[x-31,y-5]],cream);
      shape([[x+2,y-5],[x+2,y-h*.81],[x+25,y-5]],accent);
      line([[x,y],[x,y-h-6]],ink,1.2);
    }
    function facets(){
      box(0,0,400,180,ink);
      const x=range(130,270),y=range(45,135),count=12+Math.floor(random()*14);
      const point=(r,a)=>[x+r*Math.cos(a),y+r*Math.sin(a)];
      const colors=[cream,soft,mid,accent,ink];
      let previous=Array.from({length:count},()=>[x,y]);
      for(let r=19;r<440;r*=1.6){
        const ring=previous.map((_,i)=>point(r*range(.82,1.16),TAU*i/count+r*.001));
        ring.forEach((p,i)=>{
          const j=(i+1)%count;
          for(const tri of [[previous[i],p,ring[j]],[previous[i],previous[j],ring[j]]]){
            shape(tri,colors[Math.floor(random()*5)]);line([...tri,tri[0]],ink,.7);
          }
        });
        previous=ring;
      }
    }
    function ribbons(){
      box(0,0,400,180,ink);
      const phase=random()*TAU;
      for(let i=0;i<76;i++){
        const pts=[];
        for(let x=0;x<=400;x+=2)pts.push([x,90+40*Math.sin(x/46+i*.041+phase)+32*Math.cos(x/28-i*.034)+i*.84-32]);
        line(pts,[soft,cream,accent,mid][Math.floor(i/19)],1.12);
      }
    }
    function arcade(){
      box(0,0,400,180,gradient(0,160,ink,mid,accent));stars(41);
      const x=range(137,263);
      disk(x,80,54,gradient(25,135,cream,accent));
      for(let i=0;i<8;i++)box(x-55,67+i*7,110,1+i*.43,mid);
      box(0,117,400,63,ink);
      for(let i=-12;i<=12;i++)line([[x+i*10,117],[x+i*58,180]],soft,.65);
      for(let i=0;i<10;i++)box(0,117+i*i*.8,400,.8,soft);
    }
    function mountains(){ridges(true);}
    function dunes(){ridges(false);}
    const styles=[mountains,planet,botanical,skyline,sea,facets,ribbons,arcade,dunes];
    ctx.save();styles[(base+variant)%styles.length]();ctx.restore();
    for(let i=0;i<3500;i++)box(random()*400,random()*180,.7,.7,i%2?'#ffffff26':'#10102022');
  }
  const observer=new IntersectionObserver(records=>{
    for(const record of records){
      if(!record.isIntersecting)continue;
      const canvas=record.target;
      paint(canvas,byKey.get(canvas.dataset.word));
      observer.unobserve(canvas);
    }
  },{rootMargin:'150px'});
  function create(entry){
    const canvas=document.createElement('canvas');
    canvas.dataset.word=entry.key;
    canvas.setAttribute('aria-hidden','true');
    observer.observe(canvas);
    return canvas;
  }
  function change(entry){
    const next=version(entry)+1;
    versions.set(entry.key,next);
    try{localStorage.setItem(keyFor(entry),String(next));}catch{}
    for(const canvas of document.querySelectorAll('canvas[data-word]')){
      if(canvas.dataset.word===entry.key)paint(canvas,entry);
    }
  }
  function diversify(entries){
    const used=new Set();
    const ordered=[...entries].sort((a,b)=>Number(versions.has(b.key))-Number(versions.has(a.key)));
    for(const entry of ordered){
      if(used.size===9)used.clear();
      let current=version(entry);
      const base=hash(entry.key);
      if(!current && used.has(base%9)){
        try{
          if(!localStorage.getItem(keyFor(entry))){
            while(used.has((base+current)%9))current++;
            versions.set(entry.key,current);
          }
        }catch{}
      }
      used.add((base+current)%9);
      try{localStorage.setItem(keyFor(entry),String(current));}catch{}
    }
  }
  return {create,change,diversify};
})();
