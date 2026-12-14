// Timeline in seconds: incantation, word convergence, beam, impact, embers.
// The renderer observes a committed cast and never mutates the underlying run.
window.spellShow=function(field,sentence,job){
 if(!field)return;
 const reduced=reducedMotion.matches;
 field.querySelector('.nova')?.remove();
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
 if(!g)return;
 canvas.className='nova';canvas.setAttribute('aria-hidden','true');
 const w=field.clientWidth,h=field.clientHeight;
 if(!w||!h)return;
 const ratio=Math.min(2,devicePixelRatio||1);
 canvas.width=w*ratio;canvas.height=h*ratio;
 field.append(canvas);
 const actor=field.querySelector('.heroRig');
 for(const n of [actor,actor?.querySelector('.castArm'),actor?.querySelector('.cape')]){
  if(!n||reduced)continue;
  const poses=n===actor?['none','translateY(-12%) rotate(-5deg)','translateY(-11%) rotate(-8deg)','translateX(13%) rotate(7deg)','none']:
    n.classList.contains('cape')?['none','rotate(12deg)','rotate(30deg)','rotate(48deg)','none']:['none','rotate(-47deg)','rotate(-84deg)','rotate(-16deg)','none'];
  n.animate(poses.map((transform,i)=>({transform,offset:[0,.29,.52,.66,1][i]})),{duration:1360,easing:'ease-in-out'});
 }
 const teal=['#87f7ff','#85ffd2','#ffcf83'][job],violet=['#a884ff','#57baff','#ff82ae'][job];
 const tau=2*Math.PI,clamp=x=>Math.max(0,Math.min(1,x)),out=x=>1-(1-clamp(x))**3;
 const letters=sentence.split(/\s+/).filter(Boolean).slice(0,12);
 const slot=field.querySelector('[data-struck] .ccq-unitArt')?.getBoundingClientRect();
 const x0=w*(slot ? .21 : .318),y0=h*.49,x1=slot?slot.left+slot.width/2-field.getBoundingClientRect().left:w*.744,y1=h*.5,r=Math.min(h*.39,w*.165);
 function line(x,y,X,Y,color,width){
  g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
 }
 function halo(x,y,size,color){
  const grad=g.createRadialGradient(x,y,0,x,y,size);
  grad.addColorStop(0,'#ffffff');grad.addColorStop(.22,color);grad.addColorStop(1,color+'00');
  g.fillStyle=grad;g.fillRect(x-size,y-size,size*2,size*2);
 }
 function ring(x,y,size,col,lineWidth){
  g.strokeStyle=col;g.lineWidth=lineWidth;g.beginPath();g.arc(x,y,size,0,tau);g.stroke();
 }
 const t0=performance.now();
 function paint(now){
  const t=reduced?.92:Math.max(0,(now-t0)/1000);
  if(!canvas.isConnected||t>1.85){canvas.remove();return}
  const charge=out(t/.62),beam=out((t-.69)/.24),hit=clamp((t-.84)/.95);
  g.setTransform(ratio,0,0,ratio,0,0);g.clearRect(0,0,w,h);
  g.globalCompositeOperation='source-over';g.globalAlpha=charge*(1-out(hit))*.62;
  g.fillStyle='#10082b';g.fillRect(0,0,w,h);
  g.globalCompositeOperation='lighter';
  g.save();g.globalAlpha=charge*(1-out((t-.9)/.45));g.translate(x0,y0);g.rotate(t*1.4);g.scale(charge,charge);
  for(const radius of [1,.9,.66])ring(0,0,r*radius,teal,1);
  for(let i=0;i<36;i++){
   g.rotate(tau/36);
   line(0,-r,0,-r*(i%3?.94:.83),i%3?teal:'#ffdf90',1.4);
   if(i%6===0){line(0,-r*.86,r*.745,r*.43,violet,2);halo(0,-r*.86,r*.105,teal)}
  }
  halo(0,0,r*(.2+.48*charge),violet);g.restore();
  for(let i=0;i<letters.length;i++){
   const u=clamp((t-.05-i*.015)/.66);
   g.globalAlpha=clamp(u*7)*(1-clamp((u-.34)/.48));
   g.fillStyle=i%2?'#ffe9a6':'#b4ffff';g.textAlign='center';
   g.font='bold '+Math.min(19,Math.max(12,h*.104))+'px Georgia,serif';
   const angle=i*tau/letters.length+u*1.9;
   g.fillText(letters[i],x0+(1-u)*(w*.32+w*.30*Math.cos(angle)),y0+(1-u)*Math.sin(angle)*h*.46,w*.23);
  }
  if(beam>0){
   const end=x0+(x1-x0)*beam;
   g.globalAlpha=1-out((t-1.05)/.38);
   for(const [width,c] of [[.77,violet+'45'],[.46,teal+'79'],[.22,teal],[.095,'#ffffff']])line(x0,y0,end,y1,c,r*width);
   for(let i=0;i<13;i++){
    const y=y1+Math.sin(i*37+t*9)*r*.47;
    line(x0+(end-x0)*((t*2+i*.22)%1),y,end,y1,teal,1);
   }
  }
  if(hit>0){
   const v=out(hit);g.globalAlpha=(1-hit)**2;
   halo(x1,y1,r*1.28,teal);
   for(let j=0;j<3;j++)ring(x1,y1,Math.max(0,r*(v*2.1-j*.36)),j===1?violet:'#fff5cc',1.8);
   for(let i=0;i<50;i++){
    const a=i*2.4,d=r*(.65+1.68*((i*73)%50)/50),dx=d*Math.cos(a),dy=d*Math.sin(a);
    const z=v-.16*(1-hit);
    line(x1+z*dx,y1+z*dy,x1+v*dx,y1+v*dy,i%2?'#ffe3a0':teal,i%3+1);
   }
  }
  if(reduced)setTimeout(()=>canvas.remove(),750);else requestAnimationFrame(paint);
 }
 requestAnimationFrame(paint);
};
