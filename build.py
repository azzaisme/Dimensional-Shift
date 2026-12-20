from pathlib import Path
import re
def load(name):
 return Path('game/'+name).read_text()
src='\n'.join(re.sub(r'^import .*$', '',load(name+'.js'),flags=re.M).replace('export {colors,cyan,red}','').replace('export ','') for name in ['math','validation','progress','campaign','nexus','controls','expedition','menus','geometry','audio','render','ai','simulation','main'])
src=src.replace("canvas=$('canvas'),start=","start=")
Path('Shape-Up.html').write_text(load('index.html').replace('<link rel="stylesheet" href="ui.css">','<style>'+load('ui.css')+'</style>').replace('<script type="module" src="main.js"></script>','<script type="module">\n'+src+'\n</script>'))
