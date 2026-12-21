from pathlib import Path
from playwright.sync_api import sync_playwright
Path('scratch').mkdir(exist_ok=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
    page=b.new_page(viewport={'width':960,'height':540})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('**/main.js',lambda r:r.fulfill(content_type='text/javascript',body=Path('game/main.js').read_text()+'\nwindow.run=()=>g'))
    page.goto('http://127.0.0.1:3000/')
    page.click('#arcade')
    page.evaluate("""()=>{
      const g=run()
      g.change(6)
      g.enemies[4].hp=9999
      g.enemies.forEach((e,i)=>{if(i<4)g.damage(e,100,i===0)})
      if(!g.drive)throw Error('drive missing')
      g.p.safe=10
    }""")
    page.mouse.move(800,310)
    page.mouse.down()
    page.wait_for_selector('#combo.hot')
    page.screenshot(path='scratch/drive.png')
    page.mouse.up()
    page.wait_for_function('run().drive===0')
    page.wait_for_selector('#combo.cooling')
    assert not errors,errors
    print('Overdrive activation, HUD, fire and cooldown passed')
