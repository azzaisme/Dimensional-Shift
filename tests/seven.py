from pathlib import Path
Path("scratch").mkdir(exist_ok=True)
from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1000,'height':600})
 errors=[]
 page.on("pageerror",lambda e:errors.append(str(e)))
 page.route('**/main.js',lambda r:r.fulfill(content_type='text/javascript',body=Path('game/main.js').read_text()+'\nwindow.run=()=>g;window.setMode=switchMode'))
 page.goto('http://127.0.0.1:3000/')
 def snap(name):
  page.wait_for_timeout(220)
  page.screenshot(path='scratch/'+name+'.png')
 snap('intro')
 page.click('#arcade')
 print(page.evaluate("""async()=>{
 const {Game}=await import('./simulation.js')
 const {wave}=await import('./ai.js')
 const {profile}=await import('./progress.js')
 const idle={x:0,z:0}
 const check=(x,msg)=>{if(!x)throw Error(msg)}
 const test=()=>{const g=new Game();g.nodes=[];g.enemies=[];g.next=1.6;return g}
 let g=test()
 g.step({...idle,jump:true})
 check(g.p.dx>20,'dash')
 g=test()
 g.node({x:7,z:0},0,0,true)
 const enemy=(x,z=0)=>({x,z,r:.5,type:1,dx:0,dz:0,y:0,state:'spawn',timer:10,flash:0,hp:2})
 g.enemies=[enemy(4),enemy(2)]
 g.recall()
 for(let i=0;i<24&&g.shots.length;i++)g.step(idle)
 check(g.p.n===3&&!g.enemies.length&&profile.earned.includes(1),'recall')
 g.p.x=12.6;g.fire(g.p,0);g.step(idle)
 check(g.shots[0].dx<0,'ricochet')
 g=test();g.change(2);g.fire({x:-.2,z:0},0,true);g.step(idle)
 check(g.shots[0].reflected,'reflect')
 g.change(1);g.node(g.p);g.nodes[0].age=6;g.nodes[0].life=12;g.step(idle)
 check(g.nodes[0].orbit,'orbit')
 for(let i=0;i<42;i++)g.step(idle)
 check(g.p.n===6&&g.shift>0,'shift')
 g.change(1);g.enemies=[enemy(2),enemy(4)];g.fire(g.p,0)
 for(let i=0;i<6;i++)g.step(idle)
 check(!g.enemies.length,'chain')
 g.change(3);g.p.safe=0;g.hit(enemy(1));check(g.p.n===9&&g.armor>0,'armor')
 g.shots=[];g.change(4);g.perks=[0,1,2,3,4,5];g.fire(g.p,0)
 check(g.shots.length===2&&g.shots[0].explode,'mirror')
 g=test();g.wave=4;wave(g)
 const boss=g.enemies[0]
 for(let i=0;i<103;i++)g.step(idle)
 check(g.walls.length===6&&boss.state==='warn','walls')
 g.p.safe=10
 for(let i=0;i<90;i++)g.step(idle)
 check(boss.state==='attack','live walls')
 g.damage(boss,99);check(g.walls.length===0&&profile.earned.includes(3),'boss defeat')
 return 'abilities, transformations, boss and unlocks passed'
 }"""),flush=True)
 page.evaluate('run().enemies=[];run().next=0')
 page.wait_for_selector('.choice')
 snap('upgrade')
 page.keyboard.press('1')
 page.evaluate("""async()=>{const {wave}=await import('./ai.js');const g=run();g.enemies=[];g.wave=4;g.change(7);g.p.safe=100;wave(g)}""")
 page.wait_for_function("run().walls.length===6")
 snap('architect')
 page.evaluate("run().score=5140;setMode('over')")
 page.click('#archive')
 snap('records')
 page.locator('.skin').nth(3).click()
 page.reload()
 page.click('#archive')
 assert 'Jade' in page.locator('.skin.active').inner_text()
 assert '5,140' in page.locator('#panel').inner_text()
 print('saved scores and cosmetics passed',errors)
 assert not errors
