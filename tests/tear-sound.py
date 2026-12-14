"""Procedural SFX regression with browser Web Audio. Set CHROMIUM_BIN if needed.
Run with --preview /tmp/sfx.wav to export a listenable collage of synthesized clips.
"""
import argparse
from pathlib import Path
from entry import skip_prologue
from smoke import launch,local_page,sync_playwright
from math import log10
from struct import pack
import wave

ROOT = Path(__file__).resolve().parents[1]
CORE = """
window.sfxTrace = {contexts:0, clips:[], starts:0};
const NativeAC=window.AudioContext||window.webkitAudioContext;
window.AudioContext = class traced extends NativeAC {
  constructor(...a) { super(...a); sfxTrace.contexts++; }
  createBuffer(...a) { const x=super.createBuffer(...a); sfxTrace.clips.push(x); return x; }
  createBufferSource() {
    const s=super.createBufferSource(), start=s.start.bind(s);
    s.start=(...args)=>{ sfxTrace.starts++; return start(...args); };
    return s;
  }
};
"""
STEPS = [
    ("dragSlow","play('drag',0)"),("dragMid","play('drag',.5)"),("dragFast","play('drag',1)"),
    ("finish","play('finish')"),("open","play('open')"),("flip","flip(false)"),("rare","flip(true)"),
    *((cue,"battle("+repr(cue)+")") for cue in ("hit","miss","combo","reaction","spell","loot","win","item","signature","return")),
    *((cue,"battle('reaction',"+repr(cue)+")") for cue in ("melt","freeze","forge","wildfire","surge","flare","squall")),
]

def browser_qa(page,url):
    errors=[]
    page.on('pageerror',lambda err:errors.append(str(err)))
    page.add_init_script(CORE)
    page.goto(url)
    skip_prologue(page)
    assert page.evaluate("sfxTrace.contexts===0 && sfxTrace.starts===0"), "Auto-playing at startup"
    page.evaluate("""() => {
      const b=document.createElement('button');
      b.id='audio-test'; b.style='position:fixed;top:0;right:0;z-index:9999;background:white;color:black';
      b.textContent='Audio test'; b.onclick=()=>tearSound.prepare(); document.body.append(b);
    }""")
    page.locator("#audio-test").click()
    results={}
    for i,(name,call) in enumerate(STEPS,1):
        page.evaluate("tearSound."+call)
        page.wait_for_function(f"sfxTrace.starts==={i}")
        page.wait_for_timeout(68)
        results[name] = page.evaluate("""(i) => {
          const buf=sfxTrace.clips[i-1], d=buf.getChannelData(0);
          return {peak:Math.max(...Array.from(d,Math.abs)), duration:buf.duration,
            rms:Math.sqrt(d.reduce((sum,x)=>sum+x*x,0)/d.length),
            head:Array.from(d.slice(0,40)), tail:Array.from(d.slice(-40)),
            sampleRate:buf.sampleRate}
        }""",i)
        assert .03 < results[name]["peak"] < .24, (name,results[name])
        assert .06 < results[name]["duration"] < .8, (name,results[name])
        assert max(map(abs,results[name]["head"]+results[name]["tail"])) < .008, (name, results[name])
    assert page.evaluate("sfxTrace.clips.length") == len(STEPS)
    assert page.evaluate("new Set(sfxTrace.clips.map(b=>b.getChannelData(0).join(','))).size") == len(STEPS)
    page.evaluate("tearSound.battle('typo'); tearSound.play('typo')")
    assert page.evaluate("sfxTrace.starts") == len(STEPS)
    # Exact storage key, silent even under direct battle and tear actions.
    page.evaluate("document.getElementById('mute').click(); tearSound.battle('win'); tearSound.play('finish')")
    assert page.evaluate("localStorage.getItem('cet4-pack-muted')")=="true"
    assert page.evaluate("sfxTrace.starts") == len(STEPS)
    page.evaluate("document.getElementById('mute').click(); tearSound.battle('hit')")
    assert page.evaluate("sfxTrace.starts") == len(STEPS)+1
    assert page.evaluate("sfxTrace.clips.length") == len(STEPS), "Cached audio clip was regenerated"
    for name,res in results.items():
        print(f"{name:12} {1000*res['duration']:5.0f} ms   peak {20*log10(res['peak']*.82):5.1f} dBFS    RMS {20*log10(res['rms']*.82):5.1f} dBFS")
    assert not errors, errors
    return page.evaluate("sfxTrace.clips.map(b=>Array.from(b.getChannelData(0)))")

def preview(outfile,clips):
    with wave.open(str(outfile),'wb') as wav:
        wav.setparams((1,2,24000,0,"NONE","not compressed"))
        for clip in clips:
            wav.writeframes(pack('<'+'h'*len(clip),*(int(x*32767*.82) for x in clip)))
            wav.writeframes(bytes(24000//2))

if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--preview",type=Path)
    args=parser.parse_args()
    with sync_playwright() as pw,local_page(ROOT/'docs') as url:
        browser=launch(pw)
        try:
            clips=browser_qa(browser.new_page(),url)
            if args.preview:
                preview(args.preview,clips)
        finally:
            browser.close()
