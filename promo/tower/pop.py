"""30 seconds, 120 BPM. python pop.py soundtrack.wav"""
import numpy as np,wave,sys
R=44100
rng=np.random.default_rng(37)
out=np.zeros(R*30)
def add(s,d,v,kind,n=60):
 i=round(s*R);t=np.arange(min(int(R*d),len(out)-i))/R
 if not len(t):return
 p=2*np.pi*t*440*2**((n-69)/12)
 env=np.minimum(1,t*260)*np.minimum(1,(d-t)*60)
 noise=rng.normal(size=len(t))
 if kind=='kick':a=np.sin(310*t+29*(1-np.exp(-48*t)))*np.exp(-10*t)
 if kind=='hat':a=np.diff(noise,prepend=0)*np.exp(-t*45)
 if kind=='snap':a=(noise+np.sin(1250*t))*np.exp(-t*25)
 if kind=='bass':a=np.tanh(1.6*np.sin(p)+.32*np.sin(2*p))*np.exp(-3*t)
 if kind=='key':a=(np.sin(p+.65*np.sin(2*p)*np.exp(-12*t))+.26*np.sin(2.003*p))*np.exp(-4*t)
 if kind=='bell':a=(np.sin(p)+.3*np.sin(3*p))*np.exp(-6*t)
 if kind=='swish':a=np.convolve(noise,np.ones(8)/3,'same')*np.sin(np.pi*t/d)**3
 out[i:i+len(t)]+=a*v*env
for k in range(60):
 s=k/2
 chord=[[50,54,57,61],[52,56,59,62],[49,52,56,59],[42,49,52,57]][k//4%4]
 if k not in (21,51,58,59):
  add(s,.37,.8,'kick')
  add(s+.25,.14,.079,'hat')
  if k%2:add(s,.18,.25,'snap')
  add(s+.035,.32,.41,'bass',chord[0]-12)
  if k%4 in [1,3]:add(s+.37,.12,.26,'bass',chord[0])
 if k<58:
  for m in chord:add(s+(.23 if k%2 else .04),.45,.103,'key',m+12)
  if k%4 in [0,1,3]:
   for j,m in enumerate([chord[2],chord[3],chord[1]] if k%4==3 else [chord[3-k%2]]):
    for delay,g in [(0,.15),(.375,.045)]:add(s+.125*j+delay,.55,g,'key',m+24)
for s in [0.85,2.5,4,7.8,10.5,14,16,17.65,19.4,21.4,23.1,24.55,26]:
 add(max(0,s-.26),.42,.16,'swish')
for s in [4.16,8.1,12,15,17.65,19.55,26,27.5,29]:
 for j,n in enumerate([81,85,88]):add(s+.076*j,.7,.14,'bell',n)
for s in [4.88,5.6,6.32,7.04,7.76]:
 add(s-.12,.23,.066,'swish')
 add(s,.18,.07,'key',81)
out[-22050:]*=np.linspace(1,0,22050)
with wave.open(sys.argv[1],'wb') as f:
 f.setparams((1,2,R,0,'NONE',''));f.writeframes((np.tanh(out)*28600).astype('<i2').tobytes())
