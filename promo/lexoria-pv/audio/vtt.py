import json,sys
from pathlib import Path
source=json.load(open('../cues.json')); source['game']=source.pop('gameplay')
phrases=json.load(open('../phrases.json')); phrases['game']=phrases.pop('gameplay')
def stamp(t):
 t=round(t*1000)
 return f'00:{(t//60000):02d}:{(t//1000)%60:02d}.{(t%1000):03d}'
def save(title,lines):
 for lang in ('zh','en'):
   out=['WEBVTT','']
   last=0
   for i,row in enumerate(lines):
      start,end,s=row['start'],row['end'],row[lang]
      assert stamp(end)>stamp(start)>=stamp(last), (i,s,start,end,last)
      last=end
      out.extend([f'{i+1}',stamp(start)+' --> '+stamp(end),s,''])
   Path(f'out/{title}.{lang}.vtt').write_text('\n'.join(out)+'\n',encoding='utf-8')
if __name__=='__main__':save('intro',source['intro'])
