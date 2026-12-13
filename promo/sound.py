import numpy as np
from scipy.signal import butter,sosfilt
from scipy.io.wavfile import write
S=48000;out=np.zeros((S*23,2));rng=np.random.default_rng(25);p=np.pi*2
def time(d):return np.arange(int(S*d))/S
def mix(f,a,g=1,pan=0,delay=False):
 n=int(f*S/30);out[n:n+len(a)]+=g*a[:,None]*np.array([1-pan,1+pan])
 if delay:
  for j in [1,2]:mix(f+j*11.25,a,g*.23**j,-.4 if j==1 else .4)
def note(f,m,g=.1,d=.6,pan=0,kind=0):
 t=time(d);x=t*p*440*2**((m-69)/12)
 if kind==0:a=(np.sin(x+.7*np.sin(2*x)*np.exp(-16*t))+.29*np.sin(x*2.004)+.13*np.sin(x*3.01))*np.exp(-5*t)
 if kind==1:a=(np.sin(x)+.4*np.sin(x*2)+.18*np.sin(x*3))*np.exp(-2*t)
 if kind==2:a=(np.sin(x)+.52*np.sin(x*1.006)+.21*np.sin(2*x))*np.minimum(t*7,1)*np.exp(-.7*t)
 mix(f,a*g*np.minimum(1,t*320)*np.minimum(1,(d-t)*14),1,pan,kind==0)
def noise(f,d,g,h,l,shape=0):
 t=time(d);n=sosfilt(butter(3,[h,l],btype='bandpass',fs=S,output='sos'),rng.normal(size=len(t)))
 a=[np.exp(-t/d*6),np.sin(np.pi*t/d)**2,np.sin(np.pi*t/d)**.4*(.2+rng.random(len(t))*.6+.4*np.sin(t**1.12*480))][shape]
 mix(f,n*a,g)
def kick(f):
 t=time(.31);mix(f,np.sin(p*(49*t+2.55*(1-np.exp(-t*51))))*np.exp(-13*t),.62)
for i in range(11):
 f=i*60
 chord=[[50,57,61,64],[49,56,59,64],[47,54,57,61],[45,52,56,61]][i%4] if i<10 else [50,57,61,64]
 for j,m in enumerate(chord):
  note(f,m+12,.049,1.94,(j-1.5)*.32,2)
  if i!=7:note(f+j*3.75,m+12,.078,.76,(j-1.5)*.3)
 for j in ([0,22.5,37.5,52.5] if i not in [1,7,10] else [0]):
  if f+j<605:note(f+j,chord[0]-12,.245,.38,0,1);kick(f+j)
 if i in (1,7,10):continue
 for j in range(8):
  noise(f+j*7.5,.095,.049 if j%2 else .025,6500,15000)
 for j in [15,45]:
  noise(f+j,.21,.19,1600,9200);noise(f+j+1,.14,.1,500,5000)
 for j,m in enumerate([2,3,1]):
  if i in [2,3,4,8,9]:note(f+[7.5,26.25,45][j],chord[m]+24,.057,.42,j*.45-.5)
for f in [43,85,114,144,172,218,277,424,529]:
 noise(f,.44,.15,280,2600,1)
noise(70,.67,.42,1700,12500,2)
for j in range(23):noise(70+j*.84,.033,.24,900,8850)
for f in [96,125,154,183,231,300,324,342,353,369,435,548,561,582]:
 noise(f,.124,.21,350,4200);note(f,81 if f%2 else 76,.09,.25)
for f in [184,506,549]:
 for j,m in enumerate([74,81,85,88,93]):note(f+j*1.8,m,.105,1.15,j*.3-.6)
for j,m in enumerate([69,71,73,76,78,81]):
 noise(460+j*7,.08,.23,650,4900);note(460+j*7,m,.115,.23)
out=out[:21*S];out*=np.clip((21-np.arange(len(out))/S)*1.5,0,1)[:,None]
write('music.wav',S,(np.tanh(1.55*out)*30000).astype(np.int16))
