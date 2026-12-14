"""Offline QC for the exact media to be published. Requires ffprobe + ffmpeg."""
import json, re, subprocess
from pathlib import Path
DURATION={'intro':15,'world':100,'game':70,'cast':50,'recall':38}
ROOT=Path(__file__).resolve().parents[1]/'docs'/'pv'/'media'
def run(*args):return subprocess.check_output(list(map(str,args)),stderr=subprocess.STDOUT)
def second(t):
 h,m,s=t.split(':');return int(h)*3600+int(m)*60+float(s)
for key,wanted in DURATION.items():
 m=ROOT/(key+'.mp4')
 j=json.loads(run('ffprobe','-v','error','-show_streams','-show_format','-of','json',m))
 video=next(s for s in j['streams'] if s['codec_type']=='video'); audio=next(s for s in j['streams'] if s['codec_type']=='audio')
 duration=float(j['format']['duration'])
 assert abs(duration-wanted)<.12,(key,duration,wanted)
 size=(720,1280) if key=='recall' else (1920,1080)
 assert (video['codec_name'],video['width'],video['height'],video['r_frame_rate'])==('h264',*size,'60/1'),(key,video)
 assert audio['codec_name']=='aac'
 assert video['pix_fmt'] in ('yuv420p','yuvj420p') # The gameplay edit preserves full-range RGB captures.
 head=m.open('rb').read(1048576)
 assert 0<head.find(b'moov')<head.find(b'mdat'),(key,'faststart')
 for lang in ('zh','en'):
  s=(ROOT/f'{key}.{lang}.vtt').read_text('utf8')
  assert s.startswith('WEBVTT'),(key,lang,'VTT')
  cues=re.findall(r'(\d\d:\d\d:\d\d\.\d{3}) --> (\d\d:\d\d:\d\d\.\d{3})',s)
  assert len(cues)>=4 and all(0<=second(a)<second(b)<=duration+.05 for a,b in cues),(key,lang,cues)
  assert all(second(a)<=second(c) for (a,b),(c,d) in zip(cues,cues[1:])),(key,lang,'time order')
 assert (ROOT/(key+'.jpg')).stat().st_size>3000
 # Read beginning/middle/end, including actual decode and varied images.
 attempts=[]
 for t in (.3,wanted*.5,wanted-.6):
  attempts.append(run('ffmpeg','-nostdin','-hide_banner','-loglevel','error','-ss',t,'-i',m,
                      '-an','-vf','scale=112:63','-frames:v','1','-pix_fmt','rgb24','-f','rawvideo','-'))
 assert all(len(f)==112*63*3 for f in attempts) and len(set(attempts))==3,(key,'decoded frames')
 print(key,f'{duration:.2f}s',video['r_frame_rate'],f'{min(size)}p',f'{m.stat().st_size/1048576:.2f} MiB','H.264/AAC + ZH/EN VTT + seek/decode',flush=True)
