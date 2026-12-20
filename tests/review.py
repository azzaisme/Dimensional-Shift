"""Regression checks for the two blind review passes. Uses an isolated browser context."""
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',
                                args=['--no-sandbox', '--enable-unsafe-swiftshader'])
    ctx = browser.new_context()
    url = 'http://127.0.0.1:3000/'
    errors = []
    page = ctx.new_page()
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(url)
    page.set_default_timeout(10000)
    page.click('#archive')
    page.keyboard.press('Shift+Tab')
    assert not page.evaluate("document.activeElement.id==='arcade'")
    page.keyboard.press('Escape')
    assert page.evaluate("document.activeElement.id==='archive'")
    page.click('#start')
    page.get_by_text('Settings',exact=True).click()
    page.get_by_text('Master volume',exact=True).click()
    assert 'Master volume' in page.evaluate('document.activeElement.innerText')
    other = ctx.new_page()
    other.goto(url)
    other.set_default_timeout(10000)
    page.get_by_text('Campaign',exact=True).click()
    page.click('.featured')
    key='shape-up:records:1'
    before = page.evaluate('(key)=>localStorage.getItem(key)',key)
    assert '"stage":1' in before
    other.click('#start')
    other.get_by_text('Settings',exact=True).click()
    other.get_by_text('Master volume',exact=True).click()
    assert other.evaluate('(key)=>localStorage.getItem(key)',key)==before
    other.close()
    page.keyboard.press('Escape')
    page.click('#arcade')
    assert page.evaluate('(key)=>JSON.parse(localStorage.getItem(key)).atlas.seen.length>0',key)
    page.reload()
    page.evaluate("""async()=>{
    const {Game}=await import('./simulation.js')
    const {mission,atlas,checkpoint}=await import('./campaign.js')
    const {validateProfile}=await import('./validation.js')
    const {profile}=await import('./progress.js')
    const {think}=await import('./ai.js')
    const {stats}=await import('./campaign.js')
    const check=(v,msg)=>{if(!v)throw Error(msg)}
    const idle={x:0,z:0}
    const make=(kind='Story',id=0,stage=1)=>new Game({...mission(kind,id),stage})
    const d=structuredClone(profile)
    delete d.atlas.checkpoint.run.kind
    let rejected=false
    try{validateProfile(d)}catch{rejected=true}
    check(rejected,'invalid checkpoint')
    let g=make('Story',9)
    g.enemies=[];g.next=10
    g.fire(g.p,0)
    for(let i=0;i<15;i++)g.step(idle)
    check(g.fields.find(f=>f.x===4&&f.z===0)?.hp===2,'a shot must damage a plate once')
    g=make()
    g.run.mods=[68,90];g.p.safe=0;stats(g)
    g.node({x:4,z:0},0,0,true);g.recall()
    check(g.recallCD<2,'hot capacitor')
    g.hit({x:2,z:0})
    check(g.p.safe>1.25,'surge shell')
    g.change(2);checkpoint(g)
    let cp=atlas.checkpoint
    check(new Game(structuredClone(cp.run),cp).critical,'last stand')
    for(let i=1;i<=16;i++){
      const run=make('Boss Rush',0,i),boss=run.enemies[0]
      for(let j=0;j<135;j++)think(run,boss,1/60)
      check(boss.state!=='spawn','guardian '+i+' stayed in spawn')
    }
    g=make('Boss Rush',0,3);g.nodes=[];g.change(-1);g.step(idle)
    check(g.nodes.length===1,'no fallback for a stranded dot')
    g=make()
    const thief={type:3,state:'move',x:0,z:0,r:.5,hp:11}
    g.node(thief);think(g,thief,1/60)
    check(thief.hp>11,'thief lost health')
    g=make('Trial',4,10);g.run.elapsed=299.98;g.enemies=[];g.next=1.6
    for(let i=0;i<110;i++)g.step(idle)
    check(g.event==='victory','post-kill clear delay lost Haste')
    g=make('Daily Anomaly');g.nodes=[];g.node(g.p)
    for(let i=0;i<20;i++)g.step(idle)
    check(g.score===0,'daily pickup farming')
    g=make('Story',0,30);g.run.mods=[18];g.enemies=[];g.next=0;g.change(-2);g.step(idle)
    check(!g.p.n&&!g.event&&atlas.clear===0,'death awarded victory')
    const {assistedAim}=await import('./controls.js')
    const {usableMod,fieldStep}=await import('./expedition.js')
    const targets=[.2,.35,.02].map(a=>({x:Math.cos(a),z:Math.sin(a)}))
    check(Math.abs(assistedAim(0,{x:0,z:0},targets)-.02)<.00001,'assist cone')
    g=make()
    g.step({...idle,jump:true})
    check(g.p.safe>1.4,'dash protection')
    g.perks=[5]
    const far={x:6,z:0,r:.2,hp:3,dx:0,dz:0,type:0}
    g.enemies=[far];g.p.x=0;g.blast(g.p,3)
    check(far.hp===3&&far.dx<0,'gravity pull outside slam')
    g=make('Story',18)
    g.p.x=6;g.p.z=2.8
    for(let i=0;i<80;i++)fieldStep(g,1/60)
    check(g.p.x===-6,'gate must rearm only after leaving')
    g.p.x=0;fieldStep(g,1/60);g.p.x=-6;fieldStep(g,1/60)
    check(g.p.x===6,'gate re-entry')
    for(let id=0;id<120;id++){
      check(!usableMod(mission('Trial',2),id)||(![8,9].includes(id%20)&&Math.floor(id/20)!==3),'exile rewards')
      check(!usableMod(mission('Trial',1),id)||![2,3,4,14].includes(id%20),'grounded rewards')
    }
    g=make()
    g.run.mods=[22,23,24,34,37]
    g.p.n=6;stats(g);check([2,3,4,14].every(i=>g.stats[i]>0),'lean slam bonuses')
    g.p.n=9;stats(g);check(g.stats[17]>0,'lean armor')
    g.p.n=16;const score=g.score;g.takeNode({});check(g.score===score,'overflow score')
    const daily={...mission('Daily Anomaly'),seed:20261001,elapsed:42,stage:2}
    g=new Game(daily)
    cp=structuredClone(atlas.checkpoint)
    const copy=new Game(cp.run,cp)
    check(g.time===42&&copy.time===42,'clock restored')
    for(let i=0;i<100;i++){g.step(idle);copy.step(idle)}
    check(JSON.stringify(g.enemies)===JSON.stringify(copy.enemies),'daily movement')
    }""")
    page.evaluate('(key)=>localStorage.setItem(key,"truncated")',key)
    page.reload()
    page.click('#start')
    assert page.evaluate('(key)=>localStorage.getItem(key)',key)=='truncated'
    assert page.is_visible('#saveWarning')
    assert not errors,errors
    print('Review regressions passed')
