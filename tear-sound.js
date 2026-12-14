const tearSound = (() => {
  const Context = window.AudioContext || window.webkitAudioContext;
  const toggle = document.getElementById('mute');
  let muted = false;
  let context;
  let noise;
  let output;

  try {
    muted = localStorage.getItem('cet4-pack-muted') === 'true';
  } catch {}

  if (Context) {
    toggle.hidden = false;
    toggle.setAttribute('aria-pressed', String(muted));
    toggle.addEventListener('click', () => {
      muted = !muted;
      toggle.setAttribute('aria-pressed', String(muted));
      if (output) {
        output.gain.cancelScheduledValues(context.currentTime);
        output.gain.setTargetAtTime(muted ? 0 : 0.62, context.currentTime, 0.012);
      }
      try { localStorage.setItem('cet4-pack-muted', String(muted)); } catch {}
    });
  }

  function prepare() {
    if (!Context || muted) return false;
    try {
      if (!context) {
        context = new Context();
        output = context.createGain();
        output.gain.value = 0.62;
        output.connect(context.destination);
        noise = context.createBuffer(1, Math.ceil(context.sampleRate * 0.45), context.sampleRate);
        const samples = noise.getChannelData(0);
        for (let index = 0; index < samples.length; index++) {
          samples[index] = Math.random() * 2 - 1;
        }
      }
      if (context.state !== 'running') context.resume().catch(() => {});
      return true;
    } catch {
      return false;
    }
  }

  function burst(start, duration, frequency, volume) {
    const source = context.createBufferSource();
    source.buffer = noise;
    const grain = context.createBiquadFilter();
    grain.type = 'bandpass';
    grain.frequency.value = frequency;
    grain.Q.value = 0.8;
    const level = context.createGain();
    level.gain.setValueAtTime(0.001, start);
    level.gain.exponentialRampToValueAtTime(volume, start + 0.006);
    level.gain.exponentialRampToValueAtTime(0.001, start + duration);
    source.connect(grain);
    grain.connect(level);
    level.connect(output);
    source.onended = () => {
      source.disconnect();
      grain.disconnect();
      level.disconnect();
    };
    source.start(start, Math.random() * 0.2, duration);
  }

  function play(kind, speed = 0.5) {
    if (!prepare()) return;
    const now = context.currentTime + 0.005;
    if (kind === 'drag') {
      burst(now, 0.046, 1100 + 2100 * speed + Math.random() * 750, 0.065 + 0.09 * speed);
      return;
    }
    const grains = kind === 'open' ? 8 : 3;
    for (let index = 0; index < grains; index++) {
      burst(now + index * 0.019, 0.055 + Math.random() * 0.04, 1400 + Math.random() * 2900, 0.1 + Math.random() * 0.12);
    }
    burst(now + grains * 0.019, 0.075, 880, 0.19);
  }

  let lastFlip = -1;
  function flip(rare) {
    if (!prepare()) return;
    const now = context.currentTime;
    if (!rare && now-lastFlip < .08) return;
    lastFlip = now;
    burst(now+.005,.042,2300,.09);
    if (!rare) return;
    [659.25,830.61,987.77].forEach((pitch,i) => {
      const start = now+.13+i*.09;
      const osc = context.createOscillator();
      const amp = context.createGain();
      osc.frequency.value = pitch;
      amp.gain.setValueAtTime(.001,start);
      amp.gain.exponentialRampToValueAtTime(.047,start+.016);
      amp.gain.exponentialRampToValueAtTime(.001,start+.46);
      osc.connect(amp); amp.connect(output);
      osc.start(start); osc.stop(start+.48);
      osc.onended = () => {osc.disconnect();amp.disconnect();};
    });
  }
  const cues={
    hit:[[174,.09,.065],[392,.09,.028]],
    miss:[[196,.12,.04],[139,.16,.036]],
    combo:[[440,.15,.048],[554,.18,.045],[698,.27,.04]],
    reaction:[[294,.11,.055],[440,.17,.047],[660,.21,.046],[880,.33,.037]],
    spell:[[392,.21,.05],[523,.25,.05],[659,.28,.045],[784,.36,.04],[1047,.43,.032],[98,.46,.12],[196,.4,.059],[1318,.42,.019]],
    loot:[[523,.19,.047],[659,.23,.045],[784,.36,.04]],
    win:[[392,.25,.055],[523,.22,.055],[659,.3,.05],[784,.38,.045],[1047,.52,.03]],
    item:[[330,.12,.041],[523,.18,.045]],
    return:[[131,.18,.055]]
  };
  function battle(event) {
    if(!cues[event]||!prepare())return;
    const now=context.currentTime+.01;
    cues[event].forEach(([hz,len,vol],i)=>{
      const t=now+(event==='spell'?[0,.095,.19,.31,.46,.84,.84,.89][i]:i*.052);
      const osc=context.createOscillator(),g=context.createGain();
      osc.type=event==='return'?'triangle':'sine';
      osc.frequency.setValueAtTime(hz,t);
      g.gain.setValueAtTime(.001,t);
      g.gain.exponentialRampToValueAtTime(vol,t+.011);
      g.gain.exponentialRampToValueAtTime(.001,t+len);
      osc.connect(g);g.connect(output);
      osc.start(t);osc.stop(t+len+.012);
      osc.onended=()=>{osc.disconnect();g.disconnect();};
    });
  }
  return { prepare, play, flip, battle };
})();
