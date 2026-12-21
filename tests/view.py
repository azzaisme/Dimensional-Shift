"""Check live camera switching, persistence and direct targeting in Chromium."""
from playwright.sync_api import sync_playwright
from pathlib import Path

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1100,'height':660})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('**/main.js',lambda r:r.fulfill(content_type='text/javascript',body=Path('game/main.js').read_text()+'\nwindow.run=()=>g'))
    page.goto('http://127.0.0.1:3000/')
    page.click('#arcade')
    page.keyboard.press('v')
    page.wait_for_function("run().tilt>.99")
    page.reload()
    page.click('#arcade')
    page.wait_for_function("run().tilt>.99")
    page.click('#view')
    page.wait_for_function("run().tilt<.01")
    page.evaluate('run().change(7)')
    page.wait_for_function("run().p.n>=6 && run().tilt<.01")
    page.keyboard.press('v')
    page.wait_for_function("run().tilt>.99")
    page.evaluate("""async()=>{
      const {firstTarget,aim,draw}=await import('./render.js')
      const g=run(), p=g.p
      Object.assign(p,{x:0,z:0})
      g.shake=g.aim=0
      const e={x:4,z:0,r:.5,y:2,type:1,hp:2,a:0}
      g.enemies=[{...e,x:6},{...e,x:-1},e]
      if(firstTarget(g)!==e)throw Error('closest enemy')
      g.fields=[{kind:'plate',x:2,z:0,hp:3}]
      if(firstTarget(g)!==g.fields[0])throw Error('plate')
      g.fields=[]
      for(const tilt of [0,1]){
        g.tilt=tilt
        draw(g,1,'play')
        const s=Math.min(innerWidth/31,innerHeight/19)*(1-.035*tilt)
        const a=aim(p,innerWidth/2+3.85*s,innerHeight/2-Math.sin(tilt*.78)*s*2.38,g.enemies)
        if(Math.abs(a)>1e-6)throw Error('sprite picking')
      }
    }""")
    page.set_content(Path('Shape-Up.html').read_text())
    page.click('#arcade')
    page.keyboard.press('v')
    page.wait_for_function("document.querySelector('#view span').textContent.includes('VIEW')")
    assert not errors,errors
    print('Live view, saved view, form independence, targeting and standalone passed')
