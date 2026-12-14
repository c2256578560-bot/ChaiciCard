#!/usr/bin/env python3
"""Browser validation: SVG scene guards for the current repository word index."""
from entry import enter_game
from smoke import local_page, launch, sync_playwright, pathlib, sys
import json

def main(repo):
    root=pathlib.Path(repo).resolve()
    if (root/'docs/index.html').is_file():root=root/'docs'
    with local_page(root) as url,sync_playwright() as p:
        browser=launch(p)
        pg=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce')
        errors=[]
        pg.on('pageerror',lambda e:errors.append(str(e)))
        pg.set_default_timeout(120000)
        pg.goto(url)
        enter_game(pg)
        res=pg.evaluate(r"""async()=>{
          const bad=[],external=[],dups=[],examples=[],counts={}, seen=new Map();
          const canon=svg=>svg.outerHTML.replace(/<(?:title|desc|text)\b[^>]*>.*?<\/(?:title|desc|text)>/gi,'')
            .replace(/\s+(?:id|role|lang|aria-[^= ]+|data-[^= ]+)="[^"]*"/g,'')
            .replace(/url\(#[^)]+\)/g,'url(#id)').replace(/href="#[^"]+"/g,'href="#id"');
          const root=document.createElement('div'); root.style.cssText='position:absolute;left:-1000px;top:0;width:320px;height:142px;';document.body.append(root);
          for (let i=0;i<words.length;i++){
            const e=words[i];counts[e.deck]=(counts[e.deck]||0)+1;
            try {
              const node=wordArt.create(e);root.replaceChildren(node);
              const svg=node.matches('svg')?node:node.querySelector('svg');
              if(!svg||!svg.querySelector('rect,path,circle,ellipse,polygon,line,polyline')){
                bad.push([e.key,'not inline vector']); continue;
              }
              if(/\b(?:NaN|Infinity|undefined)\b/.test(svg.outerHTML))bad.push([e.key,'invalid values']);
              if(svg.querySelector('script,foreignObject')||Array.from(svg.querySelectorAll('[href]')).some(n=>!n.getAttribute('href').startsWith('#')))external.push(e.key);
              const text=canon(svg);
              if (seen.has(text))dups.push([e.key,seen.get(text)]);else seen.set(text,e.key);
              if(i%75===0){
                const box=svg.getBBox(); if(!(box.width>0&&box.height>0))bad.push([e.key,'no visible geometry']);
                examples.push(e.key); await new Promise(r=>setTimeout(r,1));
              }
            }catch(error){bad.push([e.key,error.message]);}
          }
          return {total:words.length,decks:counts,distinctMarkup:seen.size,bad:bad.slice(0,20),external:external.slice(0,20),dups:dups.slice(0,20),examples};
        }""")
        print(json.dumps(res,indent=2,ensure_ascii=False))
        browser.close()
        assert not errors,errors
        assert res['total']==res['distinctMarkup'] and not res['bad'] and not res['external'] and not res['dups']
if __name__=='__main__':main(sys.argv[1] if len(sys.argv)>1 else '.')
