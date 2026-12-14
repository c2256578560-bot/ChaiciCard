"""Lexoria / original four-part score. All sources synthesized locally; no loops or third-party samples."""
import numpy as np, math, sys, os, json, time, functools
from scipy import signal
from scipy.io.wavfile import write,read
from pathlib import Path
from vtt import source,phrases,save
from functools import lru_cache
SR=24000
TAU=2*math.pi
LENGTHS={'intro':15,'world':100,'cast':50,'game':70}
def n(d):return int(round(d*SR))
def f(m):return 440*2**((m-69)/12)
def sin(p):return np.sin(TAU*p)
def filt(x,c,mode='lowpass',order=2):return signal.sosfilt(signal.butter(order,c,mode,fs=SR,output='sos'),x,axis=0).astype('f')
def peak(x):return np.max(abs(x))+1e-10
def rms(x):return (np.mean(x*x)+1e-10)**.5
def noise(t,rng):return rng.standard_normal(t.shape,dtype='f')
def env(t,d,a,r):return np.sin(np.minimum(1,t/a)*1.570796)**1.4 *np.sin(np.clip((d-t)/r,0,1)*1.570796)**1.4
def ts(d):return np.arange(n(d),dtype='f')/SR
def saw(ph,roll=.78,count=10):
    return sum(roll**(i-1)*sin(i*ph)/i**.64 for i in range(1,count+1))
@lru_cache(maxsize=410)
def sample(kind,m,d):
    rng=np.random.default_rng(int(299*sum(ord(x) for x in kind)+53*m+100*d))
    t=ts(d)
    hz=f(m)
    p=t*hz
    if kind in ('string','vln','choir'):
        # Unison with staggered bow pressure and ratio vibrato
        cell=kind=='string'
        choir=kind=='choir'
        attack=.20 if cell else .33 if choir else .084
        release=.36 if cell else .55 if choir else .23
        x=np.zeros_like(t)
        for delta in (0,.0046,-.0052):
            mot=rng.uniform(.9,1.1)
            q=p*(1+delta)+hz*(.00037*sin(5.4*mot*t+mot)*np.minimum(1,t*.95)+.00054*sin(.6*mot*t))+rng.random()
            if choir:
                amps=np.array([.84,.7,.36,.14,.18,.08,.03,.01])
                y=sum(sin((i+1)*q)*a*(1+1.4*math.exp(-((hz*(i+1)-675)/170)**2)) for i,a in enumerate(amps))
            else:y=saw(q,.89 if cell else .85,13 if cell else 9)
            x+=y*(1+.08*sin(mot*t*.7+rng.random()))
        x+=filt(noise(t,rng),[500,3700],'bandpass')*(.038 if choir else .067)
        x*=env(t,d,min(attack,d*.53),min(release,d*.35))*(.88+.12*sin(.24*t-.08))
    elif kind in ('horn','brass'):
        q=p+.0002*hz*sin(4.8*t)+hz*.0009*np.exp(-12*t)
        a=env(t,d,.11 if kind=='horn' else .038,min(.26,d*.38))
        drive=(1+.5*np.exp(-3*t))*(1.6 if kind=='brass' else 1)
        x=(np.tanh(drive*(sin(q)+.56*sin(2*q)+.20*sin(3*q)+.1*sin(q*4)))+.34*sin(q*1.003))*a
    elif kind=='ost':
        a=env(t,d,.011,min(.105,d*.55))*(.45+.55*np.exp(-t*13))
        x=(saw(p,.90)+.64*saw(1.0036*p+.08,.87)+.18*np.exp(-18*t)*filt(noise(t,rng),[500,2900],'bandpass'))*a
    elif kind in ('harp','bell','glass','piano','pizz','spark'):
        if kind=='piano':
            spectrum=[(1.,1),(2,.53),(3,.27),(4,.16),(5,.055),(6.015,.032)]
            fall=1.22; hammer=.13
        elif kind=='harp':
            spectrum=[(1.,1),(2,.31),(3,.32),(4,.11),(5.011,.24),(6.001,.05)]
            fall=1.92; hammer=.072
        elif kind in ('glass','bell','spark'):
            spectrum=[(1.,1),(2.002,.33),(2.77,.13),(4.13,.09),(6.13,.065),(8.72,.035)]
            fall={'glass':1.66,'bell':1.15,'spark':5.1}[kind]; hammer=.025
        else:
            spectrum=[(1.,1),(2,.5),(3,.22),(5,.32),(8,.17)]
            fall=8.2; hammer=.23
        x=np.zeros_like(t)
        for ratio,g in spectrum:
            if ratio*hz>10300: continue
            q=ratio*(p+.025*np.exp(-42*t))
            x+=g*(sin(q)+.41*sin(q*1.0024+.05))*np.exp(-t*fall*(.85+ratio*.16))
        x+=hammer*filt(noise(t,rng),[600,5200],'bandpass')*np.exp(-t*55)
        x*=env(t,d,.0035,min(.18,d*.39))
    elif kind in ('sub','pulse','pluck','bass'):
        b=np.exp(-t*(3 if kind=='pluck' else 1.6 if kind=='pulse' else .8))
        q=p+.01*np.exp(-t*34)
        x=sin(q)+.24*sin(2*q)+.15*sin(3*q)
        if kind!='sub':x+=b*saw(q,.84,7)*(.59 if kind=='bass' else .86)
        x*=env(t,d,.006 if kind!='sub' else .035,min(.13,d*.35))
        if kind=='pluck':x*=np.exp(-t*4.1)
        if kind=='pulse':x*=b
    elif kind in ('kick','tom','boom'):
        base=hz
        start,rate,fall,grain={'kick':(120,40,9,.39),'tom':(70,21,5,.5),'boom':(53,11,2.6,.27)}[kind]
        q=p+(1-np.exp(-t*rate))*start/rate
        x=(sin(q)+.36*sin(q*1.93+.05)+.14*sin(q*2.72))*np.exp(-t*fall)
        x+=grain*filt(noise(t,rng),[80,1950],'bandpass')*np.exp(-t*48)
        x+=.59*filt(noise(t,rng),[40,380],'bandpass')*np.exp(-t*7)
        x=np.tanh(x*1.28)*env(t,d,.0018,.074)
    elif kind in ('snare','hat','air','slash','impact','tick','tear','ring'):
        freq={'snare':(680,7600),'hat':(5900,9700),'air':(520,7400),'slash':(260,5900),'impact':(100,2900),'tick':(1100,4500),'tear':(820,8100),'ring':(2200,9400)}[kind]
        x=filt(noise(t,rng),freq,'bandpass')
        if kind=='snare':
            x=x*np.exp(-t*14)+(.61*sin(185*t)+.27*sin(337*t))*np.exp(-t*21)
            a=.001
        elif kind=='hat':x*=np.exp(-t*43);a=.001
        elif kind=='tick':x=(x+.44*sin(1400*t))*np.exp(-t*115);a=.001
        elif kind=='slash':x=(x+.39*filt(noise(t,rng),[130,880],'bandpass'))*(.48+.52*np.exp(-t*17));a=d*.32
        elif kind=='tear':
            x=x*(.41+.59*sin(51*t-12*t*t)**2)*(.65+.32*sin(t*8));a=.021
        elif kind=='air':
            x+=filt(noise(t,rng),[120,500],'bandpass')*1.75
            x=filt(x,2300);a=d*.6
        elif kind=='impact':x*=np.exp(-t*7);a=.003
        elif kind=='ring':x*=np.exp(-t*3);a=.006
        x*=env(t,d,a,d*(.45 if kind in ('slash','air') else .12))
    else: raise ValueError(kind)
    return (x/(np.sort(np.abs(x))[int(len(x)*.998)]+1e-5)).astype('f')

class Score:
    def __init__(self,name):
        self.name=name; self.d=LENGTHS[name]; self.mix=np.zeros((n(self.d),2),'f'); self.fx=np.zeros_like(self.mix)
        self.rng=np.random.default_rng(7929)
    def put(self,x,t,g,pan=0,fx=False):
        i=n(t); j=max(0,-i); i=max(i,0); length=min(len(self.mix)-i,len(x)-j)
        if length<=0:return
        track=self.fx if fx else self.mix
        y=x[j:j+length]
        track[i:i+length,0]+=g*(1-pan)**.5*y
        track[i:i+length,1]+=g*(1+pan)**.5*y
    def a(self,t,k,m,d,g,pan=0,fx=False,rev=False):
        x=sample(k,m,d)
        self.put(x[::-1] if rev else x,t,g,pan,fx)
    def bed(self,t,d,notes,v=.5,kind='string',drone=True):
        for i,m in enumerate(notes):
            self.a(t+i*.022,kind,m,d+.16,v*(.91 if i==0 else .73 if i==1 else .57),[-.10,.46,-.55,.22,-.25,.5][i%6])
        if drone:self.a(t,'sub',notes[0]-12,d+.19,v*.67)
    def chord(self,t,d,notes,v=.52,k='piano',arp=.018):
        for i,m in enumerate(notes):
            self.a(t+i*arp,k,m,d,v*(1 if i==0 else .8),[-.27,.29,-.46,.14,.45][i%5])
    def line(self,t,notes,step,k='harp',g=.52,d=1.2,pan=0):
        for i,m in enumerate(notes):
            if not m:continue
            self.a(t+i*step,k,m,d,g*(1 if i%4==0 else .82 if i%2==0 else .73),pan+(-1 if i%2 else 1)*.13)
    def sweep(self,t,g=1,d=.7,pan=0):
        self.a(t-d,'air',35,d*1.14,.32*g,pan,True)
        self.a(t-d,'ring',32,d,.092*g,-pan,True,True)
    def hit(self,t,g=1,m=26,drum=True):
        self.a(t,'boom',m,1.55,.89*g,0,True)
        self.a(t,'impact',m,.63,.44*g,0,True)
        self.a(t,'ring',m,1.04,.18*g,.21,True)
        if drum:self.a(t+.017,'tom',m+12,.76,.44*g,-.18,True)
    def stars(self,t,d,notes,g=.32,note='spark'):
        times=np.sort(self.rng.uniform(0,d,len(notes)))
        for i,m in enumerate(notes):self.a(t+times[i],note,m,.72,g*self.rng.uniform(.36,1),self.rng.uniform(-.77,.77),True)
    def brass(self,t,notes,d,g=.68):
        for i,m in enumerate(notes):self.a(t+i*.012,'horn',m,d,g*(1-.14*i),.22-.21*i)
    def drums(self,t,d,step,g,kit=0):
        for i in range(int(round(d/step))):
            a=t+step*i
            if kit==0:
                if i%4 in (0,2):self.a(a,'tom',34 if i%4==0 else 38,.8,g)
                if i%4==3:self.a(a+.5*step,'tom',45,.56,g*.52,.36)
                if i%8==7:self.a(a,'snare',44,.4,g*.4,-.24)
            else:
                if i%4 in (0,2) or kit==2:self.a(a,'kick',30,.5,g*.94)
                if i%4 in (1,3):self.a(a,'snare',44,.4,g*.52,.04)
                self.a(a+step*.5,'hat',47,.16,g*.19,.27)
                if i%2==0:self.a(a,'hat',46,.16,g*.084,-.29)
    def render(self):
        t0=time.time()
        globals()[self.name](self)
        dry=self.mix
        print('score',self.name,round(time.time()-t0,2),peak(dry),rms(dry),peak(self.fx),rms(self.fx),flush=True)
        s=filt(dry,26,'highpass')
        # Stereo synthetic hall: density builds over its first 80ms then decays.
        for ch in (0,1):
            ir_t=ts(2.38)
            ir=filt(self.rng.normal(0,1,len(ir_t)).astype('f'),[220,4000],'bandpass')*(1-np.exp(-ir_t*54))*np.exp(-ir_t*4.2)
            ir[:n(.028)]=0
            ir/=np.linalg.norm(ir)
            tail=signal.oaconvolve(s[:,ch],ir)[:len(s)]
            s[:,ch]+=tail*(.24*rms(s[:,ch])/rms(tail))
        # Keep the broad low midrange; clear a pocket for Mandarin consonants.
        s-=.22*filt(s,[820,4400],'bandpass')
        s=s/(rms(s)+1e-6)
        fx=self.fx/max(.106,rms(self.fx))
        out=s+fx*.74
        np.save('temp/'+self.name+'-music.npy',out)
        print('done',self.name,round(time.time()-t0,2),flush=True)

from parts import intro,cast,world,game
if __name__=='__main__':
    for title in sys.argv[1:]:Score(title).render()
