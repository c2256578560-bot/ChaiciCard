/* 词界回响 · Soft, original paper-and-felt cues. No remote assets or music.
   Short mono one-shots generated locally, cached per session, with separate
   tear/card/battle voices so long effects cannot pile up on rapid input. */
const tearSound = (() => {
  'use strict';
  const Context = window.AudioContext || window.webkitAudioContext;
  const toggle = document.getElementById('mute');
  const key = 'cet4-pack-muted';
  const mix = .82;
  const tau = Math.PI * 2;
  const cache = new Map(), voices = {};
  let muted = false, context, output, pending, resuming;
  let lastDrag = -1, lastFlip = -1;
  try { muted = localStorage.getItem(key) === 'true'; } catch {}

  function stop(channel, now, fade = .013) {
    const voice = voices[channel];
    if (!voice) return;
    delete voices[channel];
    voice.level.gain.setValueAtTime(voice.level.gain.value, now);
    voice.level.gain.linearRampToValueAtTime(0, now + fade);
    voice.source.stop(now + fade + .003);
  }

  if (Context && toggle) {
    toggle.hidden = false;
    toggle.setAttribute('aria-pressed', String(muted));
    toggle.addEventListener('click', () => {
      muted = !muted;
      toggle.setAttribute('aria-pressed', String(muted));
      if (output) {
        const now = context.currentTime;
        output.gain.cancelScheduledValues(now);
        output.gain.setTargetAtTime(muted ? 0 : mix, now, .011);
        if (muted) for (const channel of Object.keys(voices)) stop(channel, now);
      }
      pending = null;
      try { localStorage.setItem(key, String(muted)); } catch {}
    });
  }

  function prepare() {
    if (!Context || muted || document.visibilityState === 'hidden') return false;
    try {
      if (!context) {
        context = new Context();
        output = context.createGain();
        output.gain.value = mix;
        output.connect(context.destination);
      }
      if (context.state !== 'running' && !resuming) {
        // Safari may interrupt Web Audio after switching apps. Resume on the
        // next gesture and discard sounds older than the gesture itself.
        resuming = Promise.resolve(context.resume()).then(() => {
          const recent = pending;
          pending = null;
          if (recent && performance.now() - recent.at < 300) take(...recent.args);
        }).catch(() => { pending = null; }).finally(() => { resuming = null; });
      }
      return true;
    } catch { return false; }
  }

  function sample(duration, peak, build) {
    const sr = 24000;
    const buffer = context.createBuffer(1, Math.ceil(duration * sr), sr);
    const data = buffer.getChannelData(0);
    build(data,sr);
    let max = .00001;
    for (let i=0;i<data.length;i++) {
      // Window the whole clip as well as the individual grains.
      const edge=Math.min(1,i/(sr*.005),(data.length-1-i)/(sr*.011));
      data[i] *= edge*edge;
      max=Math.max(max,Math.abs(data[i]));
    }
    for (let i=0;i<data.length;i++) data[i] *= peak/max;
    return buffer;
  }

  // Soft felt-key timbre: a finite, rounded attack, quick upper partial
  // decay, and smooth tail. No hard buzzing wave shapes or sustained tones.
  function note(data,sr,at,hz,len,amp,air=.12) {
    const start = Math.round(sr*at), end = Math.min(data.length,start+Math.ceil(sr*len));
    for (let i=start;i<end;i++) {
      const t=(i-start)/sr, p=t*len**-1, f=tau*hz*t;
      const a=Math.min(1,t/.010), z=Math.min(1,(1-p)*5);
      const env=a*a*z*z*Math.exp(-3.7*p);
      const body=Math.sin(f)+.22*Math.exp(-10*p)*Math.sin(f*2)+air*Math.exp(-11*p)*Math.sin(f*2.97);
      data[i]+=amp*env*body;
    }
  }

  // Filtered short stochastic fibers. Paper stays dry; the torn edge has
  // small irregular ticks and a lower flutter, never a held static tone.
  function paper(data,sr,at,len,amp,seed,bright=.18) {
    const start=Math.round(sr*at), end=Math.min(data.length,start+Math.ceil(sr*len));
    let bod=0, h=0, prev=0;
    for (let i=start;i<end;i++) {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const t=(i-start)/(sr*len), noise=seed/2147483648-1;
      bod+=.065*(noise-bod); h+=(.10+bright)*(noise-h);
      const edge=h-bod, env=Math.min(1,t*31)**2*Math.pow(1-t,2.3);
      data[i]+=amp*env*(edge*.60+bod*.23+(edge-prev)*.12);
      prev=edge;
    }
  }

  // [offset, pitch, length, strength, softness], rooted around D major.
  // Reactions retain a common contour with a motif per reaction if supplied.
  const motifs = {
    hit:       [.145,.095,[[0,440,.105,1],[.043,587.33,.10,.32]]],
    miss:      [.222,.112,[[0,392,.101,.86],[.073,293.66,.145,1,.02]]],
    combo:     [.34,.145,[[0,369.99,.155,.65],[.048,440,.18,.90],[.101,587.33,.22,1]]],
    reaction:  [.427,.177,[[0,293.66,.18,.66],[.056,440,.20,.85],[.126,587.33,.26,1]]],
    'reaction-melt':     [.407,.175,[[0,392,.17,.95],[.048,493.88,.19,.70],[.115,659.25,.26,.64]]],
    'reaction-freeze':   [.422,.163,[[0,587.33,.19,.85],[.079,440,.22,.76],[.155,369.99,.24,.71]]],
    'reaction-forge':    [.411,.181,[[0,293.66,.17,1],[.063,369.99,.19,.62],[.119,440,.25,.89]]],
    'reaction-wildfire':[.405,.183,[[0,440,.16,.65],[.045,587.33,.20,.94],[.098,739.99,.28,.78]]],
    'reaction-surge':    [.429,.177,[[0,329.63,.16,.83],[.060,493.88,.21,.76],[.136,659.25,.26,.82]]],
    'reaction-flare':    [.429,.177,[[0,369.99,.17,.72],[.056,554.37,.23,.88],[.142,739.99,.265,.78]]],
    'reaction-squall':   [.435,.166,[[0,440,.17,.84],[.061,659.25,.20,.73],[.139,587.33,.265,.94]]],
    spell:     [.765,.232,[[0,293.66,.27,1],[.069,440,.30,.89],[.137,587.33,.39,.84],[.202,739.99,.41,.73],
                              [.284,880,.435,.73],[.284,220,.39,.40],[.318,1174.66,.43,.34,.05]]],
    loot:      [.39,.155,[[0,440,.13,.69],[.063,554.37,.175,.88],[.126,659.25,.24,1]]],
    win:       [.78,.224,[[0,293.66,.24,.89],[.087,369.99,.26,.77],[.155,440,.31,.84],
                              [.241,587.33,.50,1],[.241,293.66,.46,.52],[.241,739.99,.43,.40]]],
    item:      [.255,.105,[[0,369.99,.14,.78],[.071,493.88,.17,1]]],
    signature: [.385,.162,[[0,493.88,.19,.71],[.094,739.99,.26,.87],[.101,369.99,.23,.54]]],
    return:    [.15,.086,[[0,242,.13,1,.04]]]
  };

  function make(id) {
    if (Object.prototype.hasOwnProperty.call(motifs,id)) {
      const [duration,peak,tones] = motifs[id];
      return sample(duration,peak,(d,sr) => {
        for (const voice of tones) note(d,sr,...voice);
        if (id==='hit'||id==='return') paper(d,sr,0,.057,.21,11,.04);
        if (id==='spell'||id==='win') paper(d,sr,.19,.30,.28,413,.055);
      });
    }
    if (id.startsWith('drag')) {
      const n=Number(id.slice(4));
      return sample(.088,(.075+n*.019),(d,sr) => {
        paper(d,sr,0,.058,1,683+n*171,.11+n*.022);
        paper(d,sr,.027,.053,.62,991+n*228,.15);
      });
    }
    if (id==='flip' || id==='rare') {
      const rare=id==='rare';
      return sample(rare?.365:.092,rare?.128:.059,(d,sr) => {
        paper(d,sr,0,.082,.57,912,.15);
        if (rare) {
          note(d,sr,.035,587.33,.19,.57);
          note(d,sr,.105,739.99,.23,.60);
          note(d,sr,.173,880,.18,.46);
        }
      });
    }
    const open=id==='open';
    const len=open?.279:.158;
    return sample(len,open?.196:.174,(d,sr) => {
      const gaps=open?[0,.036,.073,.097,.144,.158,.195]:[0,.017,.042,.059,.082];
      gaps.forEach((t,i)=>paper(d,sr,t,.067+i%3*.014,i%3===1?.75:1,150+i*727, .12+i%3*.041));
      note(d,sr,len-.09,181,.083,.19,.02);
    });
  }

  function take(channel,id,strength=1) {
    if (muted || document.visibilityState === 'hidden' || context?.state !== 'running') return;
    const now = context.currentTime;
    let buffer = cache.get(id);
    if (!buffer) { buffer = make(id); cache.set(id,buffer); }
    const source=context.createBufferSource(), level=context.createGain();
    source.buffer=buffer;
    level.gain.value=strength;
    source.connect(level);
    level.connect(output);
    stop(channel,now);
    const voice={source,level};
    voices[channel]=voice;
    source.onended=() => {
      if (voices[channel] === voice) delete voices[channel];
      source.disconnect(); level.disconnect();
    };
    source.start(now+.006);
  }

  function trigger(...args) {
    if (!prepare()) return;
    if (context.state === 'running') take(...args);
    else pending={at:performance.now(),args};
  }

  function play(kind, speed=.5) {
    const t=performance.now();
    if (kind==='drag') {
      if (t-lastDrag<60 && lastDrag>=0) return;
      lastDrag=t;
      const step=Math.max(0,Math.min(2,Math.round((Number(speed)||0)*2)));
      trigger('tear','drag'+step);
    } else if (kind==='finish' || kind==='open') trigger('tear',kind);
  }

  function flip(rare) {
    const t=performance.now();
    if (!rare && lastFlip>=0 && t-lastFlip<61) return;
    lastFlip=t;
    trigger('card',rare?'rare':'flip');
  }

  function battle(event, variant) {
    if (!Object.prototype.hasOwnProperty.call(motifs,event)) return;
    const id='reaction-'+variant;
    trigger('battle',event==='reaction'&&Object.prototype.hasOwnProperty.call(motifs,id)?id:event);
  }

  return {prepare,play,flip,battle};
})();
