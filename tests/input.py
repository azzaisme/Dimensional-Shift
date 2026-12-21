from pathlib import Path
Path("scratch").mkdir(exist_ok=True)
from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1100,'height':660})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_default_timeout(6000)
 p.add_init_script("""window.controllerMock={connected:true,axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false}))}
 Object.defineProperty(navigator,'getGamepads',{value:()=>[controllerMock]})""")
 p.goto('http://127.0.0.1:3000/')
 def press(idx):
  for state in [True,False]:
   p.evaluate("([i,v])=>{controllerMock.buttons[i].pressed=v;return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))}",[idx,state])
 press(0)
 p.wait_for_selector('.map')
 p.get_by_text('Settings',exact=True).click()
 p.get_by_text('Camera shake',exact=True).click()
 with p.expect_download() as dl:p.get_by_text('Export save').click()
 dl.value.save_as('scratch/export.json')
 p.get_by_text('Camera shake',exact=True).click()
 p.on('dialog',lambda d:d.accept())
 with p.expect_file_chooser() as chooser:p.get_by_text('Restore save').click()
 chooser.value.set_files('scratch/export.json')
 p.wait_for_function("document.body.classList.contains('still')")
 p.get_by_text('Campaign',exact=True).click()
 p.click('.featured')
 press(3)
 assert p.locator('#view span').inner_text().endswith('VIEW')
 press(9)
 p.wait_for_selector('#report')
 press(1)
 p.wait_for_selector('#hud')
 p.wait_for_function("document.getElementById('hud').innerText.includes('3D')")
 p.evaluate("""()=>new Promise(done=>{controllerMock.buttons[7].pressed=true;requestAnimationFrame(()=>{controllerMock.buttons[7].pressed=false;done()})})""")
 p.wait_for_function("document.getElementById('status').innerText.includes('×1')")
 press(2)
 p.wait_for_function("document.getElementById('status').innerText.toLowerCase().includes('s') && document.getElementById('hud').innerText.includes('3D')")
 print('Gamepad mock, backup restore, pause and recall',errors)
 assert not errors
