from pathlib import Path
Path("scratch").mkdir(exist_ok=True)
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
 page=b.new_page()
 page.goto('http://127.0.0.1:3000/')
 for i in [0,1,2,11,23]:
  print(page.evaluate("""async id=>{
 const {Game}=await import('./simulation.js'),{mission}=await import('./campaign.js'),{decide}=await import('./expedition.js')
 let r=mission('Story',id);r.seed=113
 const g=new Game(r)
 for(let i=0;i<60*60*42&&g.p.n&&g.event!=='victory';i++){
 if(g.event){decide(g,g.event==='mod'?g.choices[0]:0);continue}
 const p=g.p
 const d=o=>Math.hypot(o.x-p.x,o.z-p.z)
 const nearest=list=>list.reduce((a,b)=>!a||d(b)<d(a)?b:a,null)
 const e=nearest(g.enemies),b=g.fields.find(f=>f.kind==='beacon'),n=nearest(g.nodes)
 let target=(p.n<5&&n)||b||e||n
 if(e)g.aim=Math.atan2(e.z-p.z,e.x-p.x)
 if(!target)target=p
 g.step({x:target.x-p.x,z:target.z-p.z,shoot:p.n>3&&!!e,recall:g.recallCD<=0&&p.n<8,jump:!!e&&d(e)<3.5&&p.y<.1})
 }
 return [id,g.wave,r.elapsed,g.score,g.p.n,g.event,g.pack]
 }""",i),flush=True)
