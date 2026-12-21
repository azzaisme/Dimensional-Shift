from pathlib import Path
Path("scratch").mkdir(exist_ok=True)
from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1100,'height':660})
 page.set_default_timeout(5000)
 errors=[]
 page.on("pageerror",lambda e:(errors.append(str(e)),print(e,flush=True)))
 page.on('console',lambda m: print(m.text[:240]) if m.type=='error' else None)
 def snap(name):
  page.wait_for_timeout(300);page.screenshot(path='scratch/'+name+'.png')
 page.goto('http://127.0.0.1:3000/')
 snap('title')
 page.click('#start')
 snap('nexus')
 page.click('.map .tile')
 snap('story')
 page.keyboard.press('Escape')
 page.click('#arcade')
 assert page.locator('.prime').is_visible()
 page.reload()
 page.click('#start')
 page.click('.prime')
 page.wait_for_selector('#hud')
 print('resume verified',flush=True)
 print(page.evaluate("""async()=>{
 const {Game}=await import('./simulation.js'), {mission,atlas}=await import('./campaign.js'), {decide}=await import('./expedition.js')
 function sim(kind,id){
 const r=mission(kind,id),g=new Game(r)
 const seen=new Set()
 for(let i=0;i<800;i++){
 if(g.event==='victory')return seen.size
 if(g.event){decide(g,g.event==='mod'?g.choices[0]:g.event==='route'?(kind==='The Void'?3:[10,20].includes(g.wave)?2:1):0);continue}
 seen.add(g.wave)
 for(let t=0;t<3;t++)g.step({x:0,z:0})
 for(const e of g.enemies)g.damage(e,10000)
 g.next=0;g.marks=20;g.step({x:0,z:0})
 if(!Number.isFinite(g.score)||!g.p.n)throw Error('invalid game')
 }
 throw Error('stuck '+kind+' '+g.event+' '+g.wave)
 }
 for(let i=0;i<24;i++)if(sim('Story',i)!==30||atlas.clear!==i+1)throw Error('progression')
 for(let i=0;i<40;i++)sim('Trial',i)
 for(let i=0;i<20;i++)sim('Ascension',0)
 for(const k of ['Daily Anomaly','Boss Rush','The Void'])sim(k,0)
 return [atlas.clear,atlas.won.length,atlas.secret.length,atlas.tier,atlas.ending]
 }"""),flush=True)
 page.set_content(Path('Shape-Up.html').read_text())
 page.click('#start')
 page.wait_for_selector('.map')
 print('standalone loaded',errors)
 assert not errors
