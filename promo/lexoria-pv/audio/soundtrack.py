"""Score-only release master. Input: stereo 24-kHz *-music.npy from score.py.
The voice drafts are not read by this script."""
from pathlib import Path
import sys
import numpy as np
from scipy.signal import butter, sosfilt, resample_poly
from scipy.ndimage import uniform_filter1d, maximum_filter1d
from scipy.io.wavfile import write

RATE=24000
LENGTHS={'intro':15,'world':100,'cast':50,'game':70}
def score_only(name,stems,out):
    secs=LENGTHS[name]
    track=np.load(stems/f'{name}-music.npy').astype(np.float32)
    assert track.shape==(secs*RATE, 2) and np.isfinite(track).all()
    estimate=np.sqrt(np.maximum(1e-7,uniform_filter1d((track**2).mean(axis=1),RATE)))
    track *= np.clip((estimate/.11)**-.36,.67,1.7)[:,None]
    track=sosfilt(butter(2,25,'highpass',fs=RATE,output='sos'),track,axis=0).astype(np.float32)
    track *= .112 / max(1e-8, np.sqrt(np.mean(track**2)))
    tops=maximum_filter1d(np.abs(track).max(axis=1),876)
    track *= np.minimum(1,.69/np.maximum(.001,tops))[:,None]
    target=resample_poly(track,2,1,axis=0)
    target[:4800] *= np.linspace(0,1,4800)[:,None]
    release=int(48000*(.42 if name=='intro' else .65))
    target[-release:] *= np.linspace(1,0,release)[:,None]
    if np.max(np.abs(target))>.74: target *= .74/np.max(np.abs(target))
    assert target.shape==(secs*48000,2) and np.isfinite(target).all()
    write(out/f'{name}.wav',48000,np.rint(target*32767).astype(np.int16))
    print(name,target.shape,float(np.max(np.abs(target))),flush=True)

if __name__=='__main__':
    stems,out=map(Path,sys.argv[1:3]);out.mkdir(parents=True,exist_ok=True)
    for name in LENGTHS:score_only(name,stems,out)
