"""Isolated browser QA on a real pre-squads floor 16 checkpoint.
Run: CHROMIUM_BIN=/path/to/chromium python tests/group-save.py
GROUP_ROOT may point at a separate integrated preview. Only loopback storage.
"""
import json
import os
from pathlib import Path

from entry import enter_game, skip_prologue
from smoke import launch, local_page, sync_playwright

ROOT = Path(os.getenv("GROUP_ROOT", Path(__file__).resolve().parents[1])).resolve()
LEGACY = Path(__file__).with_name('fixtures') / 'spire-solo-pending.json'

# Run the actual browser save adapter on each step. Focus on persistence,
# not balance: correct answers, prepared sentences and deterministic routing.
TRAVERSE = """({until}) => {
  const c=ChaiciBattleCore, m=TowerSpire, hero=Heroes.stats();
  const fail=what=>{throw Error(what+' at '+s.stage+'/'+s.phase)};
  let s=readTowerRun();
  for(let i=0;i<1200;i++) {
    const p=readProfile(), prev=s, r=s.enemies||[s.enemy], node=m.current(s.spire);
    if(s.phase==='defeat')fail('unexpected defeat');
    if(s.enemies && (!m.validFormation(s) || s.enemies[s.targetIndex]!==s.enemy))
      fail('reloaded target');
    if(until==='entry' && s.stage===17)return;
    if(until==='ko' && s.enemies && s.phase==='turn' && r.some(e=>!e.hp))return;
    if(s.phase==='complete')return;
    let n;
    if(['victory','stop'].includes(s.phase)){
      const rank={rest:5,event:3,shop:4,elite:2,fight:1,boss:0};
      const dest=m.choices(s.spire).sort((a,b)=>rank[b.kind]-rank[a.kind])[0];
      n=c.advanceSpire(s,dest.id,{entries:s.entries,bookmark:s.player.hp<18?'spring':'edge'});
    } else if(s.phase==='question') {
      const idx=s.question.options.indexOf(s._cards[s.question.key].meaning);
      n=c.answer(s,idx,hero);
    } else if(s.ultimateReady) {
      const bank=ChaiciTowerSentence.bank(s);
      const best=bank.examples.filter(Boolean).sort((a,b)=>b.damage-a.damage)[0];
      n=c.castUltimate(s,ChaiciTowerSentence.evaluate(best.tokens,s));
    } else if(s.hand.length && s.player.energy) {
      n=c.play(s,[...s.hand].sort((a,b)=>b.damage-a.damage)[0].key);
    } else n=c.endTurn(s,{hero});
    if(n===s)fail('no progress');
    const won=['victory','complete'].includes(n.phase);
    const reward=won?node.reward:n.phase==='stop'?m.current(n.spire).reward:0;
    const foes=n.enemies||[n.enemy], ledger={...p.towerBestiary};
    if(n.phase!=='stop')foes.forEach((e,j)=>{
      const fell=prev.stage===n.stage && r[j].hp>0 && e.hp===0;
      ledger[e.id]=(ledger[e.id]||0)+(fell?1:0);
    });
    if(!saveTowerRun(n,{coins:reward}))fail('write rejected');
    const q=readProfile();
    if(JSON.stringify(ledger)!==JSON.stringify(q.towerBestiary))fail('wrong monster credited');
    if(q.towerGold!==p.towerGold+reward || q.towerGold!==n.stats.coins ||
       q.towerCareer.coins!==q.towerGold)fail('wallet mismatch');
    if(q.towerCareer.kills!==n.stats.kills+(n.stats.groupKills||0))fail('career KO');
    if(q.towerCareer.correct!==n.stats.correct)fail('career answers');
    if((q.towerCareer.elite||0)!==(p.towerCareer.elite||0)+Number(won&&node.kind==='elite'))
      fail('elite payout');
    if((q.towerCareer.wins||0)!==Number(n.phase==='complete'))fail('finish payout');
    const chapters=[8,16,24,32,40].filter(k=>k<n.stage || k===n.stage && won);
    if(JSON.stringify(chapters)!==JSON.stringify(getTowerLore(q).unlocked))fail('guardian proof');
    if(won || n.phase==='stop'){
      if(!saveTowerRun(n,{coins:reward}))fail('replay rejected');
      const again=readProfile();
      for(const k of ['towerGold','towerBestiary','towerCareer','towerLore','history']){
        if(JSON.stringify(q[k])!==JSON.stringify(again[k]))fail('duplicate '+k);
      }
    }
    s=readTowerRun();
  }
  fail('limit');
}"""


def check(browser, url):
    p=browser.new_page(viewport={'width':390,'height':744},has_touch=True,
                       is_mobile=True,reduced_motion='reduce',locale='zh-CN')
    p.set_default_timeout(16000)
    errors=[]
    p.on('pageerror',lambda exc: errors.append(str(exc)))
    p.goto(url)
    skip_prologue(p)
    js=p.evaluate
    old=json.loads(LEGACY.read_text('utf8'))
    js("""r=>{
      localStorage.setItem(storageKey,JSON.stringify(r.entries.map(e=>e.key)));
      const pr={...readProfile(),towerHeroId:r.heroId,towerRun:r,towerRevision:1,
        towerCareer:{...r.stats},towerGold:r.stats.coins,towerItems:{potion:2},
        towerBestiary:Object.fromEntries(r.routeHistory.map(id=>[id,Number(id!==r.enemy.id)]))};
      localStorage.setItem(clubKey,JSON.stringify(pr));
    }""",old)

    def reload_exact():
        before=js('readProfile()')
        p.reload()
        enter_game(p)
        after=js('readProfile()')
        for key in ('towerRun','towerHeroId','towerRevision','towerGold','towerBestiary',
                    'towerCareer','towerLore','towerItems','towerBelt','history'):
            assert after.get(key)==before.get(key), 'reload changed '+key
        assert p.locator('#battle').is_visible() and not errors,errors

    reload_exact()
    assert js('readTowerRun()')==old
    assert p.locator('.ccq-prompt').is_visible()
    idx=old['question']['options'].index(old['_cards'][old['question']['key']]['meaning'])
    p.tap(f'[data-battle-action=answer][data-value="{idx}"]')
    result=js('readProfile()')
    assert result['towerRun']['lastAnswer']['correct'] and 'enemies' not in result['towerRun']
    card=next(c for c in old['hand'] if c['key']==old['question']['key'])
    assert result['towerRun']['player']['energy']==old['player']['energy']+card.get('refund',0)
    assert result['towerCareer']['correct']==old['stats']['correct']+1
    assert result['towerGold']==old['stats']['coins'] and result['towerItems']=={'potion':2}
    print('PASS pre-squad floor 16 pending question, actions, wallet and inventory',flush=True)
    js(TRAVERSE,{'until':'entry'})
    reload_exact()
    target=p.locator('[data-battle-action=selectTarget][data-value="1"]')
    target.tap()
    assert js('readTowerRun().targetIndex===1')
    key=js('readTowerRun().hand[0].key')
    p.tap(f'[data-battle-action=play][data-value="{key}"]')
    pending=js('readTowerRun()')
    assert pending['question']['targetIndex']==pending['targetIndex']==1
    reload_exact()
    assert p.locator('.ccq-prompt').is_visible()
    assert js("""()=>{
      const r=readTowerRun();
      if(r.enemy!==r.enemies[1])return false;
      const bad=structuredClone(r);bad.question.targetIndex=0;
      const changed=structuredClone(r);changed.enemies[1].id=changed.enemies[0].id;
      const before=localStorage.getItem(clubKey);
      return !saveTowerRun(bad) && !saveTowerRun(changed) && before===localStorage.getItem(clubKey);
    }""")
    idx=pending['question']['options'].index(pending['_cards'][key]['meaning'])
    p.tap(f'[data-battle-action=answer][data-value="{idx}"]')
    after=js('readTowerRun()')
    assert after['enemies'][1]['hp']<pending['enemies'][1]['hp']
    assert after['enemies'][0]['hp']==pending['enemies'][0]['hp']
    js(TRAVERSE,{'until':'ko'})
    reload_exact()
    knocked=js('readProfile()')
    assert knocked['towerRun']['phase']=='turn' and knocked['towerRun']['stats']['groupKills']==1
    assert knocked['towerGold']==result['towerGold']+old['enemy']['coins']
    assert knocked['towerCareer']['kills']==old['stats']['kills']+2
    print('PASS switched target, pending side target, partial KO and no premature loot',flush=True)
    js(TRAVERSE,{'until':'finish'})
    reload_exact()
    final=js('readProfile()')
    assert final['towerRun']['phase']=='complete' and final['towerCareer']['wins']==1
    assert final['towerLore']['unlocked']==[8,16,24,32,40]
    assert final['towerCareer']['kills']==sum(final['towerBestiary'].values())
    assert js("""()=>{
      const s=readTowerRun(),pr=readProfile();pr.towerRevision++;
      localStorage.setItem(clubKey,JSON.stringify(pr));
      const before=localStorage.getItem(clubKey);
      return !saveTowerRun(s,{coins:s.enemy.coins}) && before===localStorage.getItem(clubKey);
    }""")
    assert not errors,errors
    print('PASS progression to floor 40, no duplicate rewards, five memories, stale save protection:',
          final['towerCareer'],flush=True)
    p.close()


if __name__=='__main__':
    with local_page(ROOT/'docs') as url,sync_playwright() as pw:
        browser=launch(pw)
        check(browser,url)
        browser.close()
