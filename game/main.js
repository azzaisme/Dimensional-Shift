import {nexus,interlude} from './nexus.js'
import {atlas,mission,worlds,modText,titleOf} from './campaign.js'
import {decide,finishRun,objective} from './expedition.js'
import {assistedAim,controller} from './controls.js'
import {profile,record,save} from './progress.js'
import {offer,records,updateHUD} from './menus.js'
import {music} from './audio.js'
import {draw,aim} from './render.js'
import {Game} from './simulation.js'
import {mute,muted,unlock,play} from './audio.js'
const $=s=>document.querySelector(s),canvas=$('canvas'),start=$('#start'),hud=$('#hud')
let g=new Game(),mode='home',keys=new Set(),recall=false,held=false,jump=false,click=false,mx=innerWidth*.7,my=innerHeight*.5
function homeScreen(){
 mode='home';keys.clear();g=new Game()
 document.body.classList.remove('play')
 $('#nexus').hidden=$('#panel').hidden=$('#live').hidden=hud.hidden=$('#result').hidden=true
 $('#report').hidden=true
 $('#menu').hidden=$('#title').hidden=$('footer').hidden=false
 start.textContent='ENTER NEXUS';$('#arcade').textContent='▷  ARCADE';canvas.style.filter=''
}
function openHub(){
 homeScreen();mode='hub';$('#menu').hidden=$('footer').hidden=true
 nexus(launch,homeScreen)
}
function launch(kind,id){
 unlock()
 const cp=kind==='resume'?atlas.checkpoint:null
 g=new Game(cp?structuredClone(cp.run):mission(kind,id),cp)
 g.announce(worlds[g.run.chapter][0],objective(g))
 switchMode('play')
}
function eventPanel(){
 switchMode('event')
 interlude(g,v=>{
 if(['victory','lost'].includes(g.event)){openHub();return}
 decide(g,v)
 if(g.event)eventPanel()
 else switchMode('play')
 })
}
function switchMode(next){
 mode=next
 $('#nexus').hidden=true;acc=0
 $('#arcade').textContent=g.run?'◇  SAVE & EXIT':'◇  NEXUS'
 if(document.activeElement?.tagName==='BUTTON')document.activeElement.blur()
 if(next==='over')record(g)
 $('#live').hidden=mode!=='play'
 $('#panel').hidden=mode!=='upgrade'
 if(mode==='upgrade')offer(g,select)
 recall=held=jump=click=false
 document.body.classList.toggle('play',mode==='play')
 $('#menu').hidden=mode==='play'||mode==='upgrade'||mode==='event';$('#title').hidden=true
 $('#result').hidden=mode==='play';hud.hidden=mode!=='play'
 $('footer').hidden=mode==='upgrade'||mode==='event'
 $('h1').textContent=mode==='pause'?'PAUSED':'SHATTERED'
 $('p').innerHTML='WAVE '+g.wave+' &nbsp; / &nbsp; SCORE '+g.score+'<br>PEAK VERTICES '+g.peak
 const report=$('#report')
 report.hidden=mode!=='pause'||!g.run
 if(!report.hidden){
 const r=g.run
 const list=[...new Set(r.mods)].map(id=>modText(id)[0]+' ×'+r.mods.filter(i=>i===id).length)
 report.innerHTML='<b>'+(r.kind==='Story'?titleOf(r.id):r.kind)+'</b><span>'+worlds[r.chapter][2]+'</span><span>'+r.credits+' credits · '+r.loot+' unbanked cores</span>'+list.map(x=>'<div>'+x+'</div>').join('')+(r.kind==='Story'?'<span>Nexus rescue restores seven vertices on a fatal hit. It recharges in '+g.rescueTime+' seconds. Wave clears cut eight seconds off the cooldown. At one vertex, Recall fires automatically when ready.</span>':'')+'<span>Save & exit restarts this wave.</span>'
 }
 start.textContent=mode==='pause'?'RESUME':'RESTART'
 canvas.style.filter=mode==='play'?'':'brightness(.32) blur(3px)'
}
function begin(){
 if(mode==='home'){openHub();return}
 if(mode==='hub'||mode==='event')return
 unlock();if(mode!=='pause'){g=new Game();play('node')}
 switchMode('play');start.blur()
}
function select(i){
 if(mode!=='upgrade'||g.choices[i]===undefined)return
 g.choose(i);switchMode('play')
}
function closeRecords(){
 $('#panel').hidden=true;$('#menu').inert=$('nav').inert=false;$('#archive').focus()
}
$('#archive').onclick=()=>{
 $('#menu').inert=$('nav').inert=true
 records(closeRecords)
}
start.onclick=begin
$('#arcade').onclick=()=>{
 if(mode==='home'){unlock();g=new Game();switchMode('play')}
 else {if(g.run)save();openHub()}
}
function switchView(){
 if(mode!=='play')return
 const angled=atlas.camera==='3D'||(atlas.camera!=='2D'&&g.p.n>=6)
 atlas.camera=angled?'2D':'3D'
 $('#view').blur()
 save()
}
$('#view').onclick=switchView
$('#pause').onclick=()=>switchMode('pause')
$('#sound').onclick=()=>{
 unlock();mute();$('#waves').setAttribute('d',muted?'M16 9L22 15M16 15L22 9':'M16 8Q20 12 16 16 M19 5Q26 12 19 19')
 if(!muted)play('node')
}
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
window.onkeydown=e=>{
 if(e.repeat)return
 unlock()
 if(e.code==='KeyV')switchView()
 if(e.code==='KeyM')$('#sound').click()
 if(mode==='hub'||mode==='event'){
 if(e.code==='Escape'&&mode==='hub')homeScreen()
 if(mode==='event'&&['1','2','3','4'].includes(e.key))$('#nexus').querySelectorAll('.tile')[Number(e.key)-1]?.click()
 return
 }
 if(mode==='upgrade'){select(Number(e.key)-1);return}
 if(!$('#panel').hidden){if(e.code==='Escape')closeRecords();return}
 if(e.code==='KeyE')recall=true
 if(e.code==='Escape'||e.code==='KeyP'){
 if(mode==='play')switchMode('pause')
 else if(mode==='pause')begin()
 }
 if(e.code==='Enter'&&mode!=='play'&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();begin()}
 if(e.code==='Space'){e.preventDefault();jump=true}
 keys.add(e.code)
}
window.onkeyup=e=>keys.delete(e.code)
window.onblur=()=>{keys.clear();if(mode==='play')switchMode('pause')}
canvas.oncontextmenu=e=>e.preventDefault()
function point(e){stickAim=null;mx=e.clientX;my=e.clientY}
canvas.onpointermove=point
canvas.onpointerdown=e=>{
 if(mode!=='play')return
 point(e)
 if(e.button===2)jump=true
 if(e.button===0)held=click=true
}
window.onpointerup=e=>{if(!e.button)held=false}
const key=(a,b)=>+(keys.has('Key'+a)||keys.has('Arrow'+b))
let lastDraw=null,stickAim=null
let last=performance.now(),acc=0,t=0
function frame(now){
 const delta=Math.min(.1,(now-last)/1000);last=now
 const pad=controller(mode,{view:switchView,pause:()=>switchMode('pause'),back:()=>{
 if(!$('#panel').hidden&&mode!=='upgrade')closeRecords()
 else if(mode==='hub')homeScreen()
 else if(mode==='pause')begin()
 }})
 document.body.classList.toggle('contrast',atlas.contrast)
 document.body.classList.toggle('still',!atlas.motion)
 if(mode==='play'||mode==='home')t+=delta
 if(mode==='play'){
 music(g.p.n,g.streak,g.drive)
 acc+=delta
 if(pad?.aim!=null)stickAim=pad.aim
 if(!pad)stickAim=null
 g.aim=stickAim??aim(g.p,mx,my,g.enemies)
 if(atlas.assist&&g.run?.kind!=='Daily Anomaly'){
 g.aim=assistedAim(g.aim,g.p,g.enemies)
 }
 if(pad?.jump)jump=true
 if(pad?.recall)recall=true
 while(acc>=1/60){
 g.step({x:pad?.x||key('D','Right')-key('A','Left'),z:pad?.z||key('S','Down')-key('W','Up'),jump,recall,shoot:click||held||pad?.shoot})
 recall=jump=click=false;acc-=1/60
 if(g.run&&!g.p.n)finishRun(g,false)
 if(g.event){eventPanel();break}
 if(!g.p.n){switchMode('over');break}
 if(g.choices.length){switchMode('upgrade');break}
 }
 updateHUD(g)
 const view=$('#view span'),label=atlas.camera==='2D'||atlas.camera==='3D'?atlas.camera+' VIEW':'2D / 3D'
 if(view.textContent!==label)view.textContent=label
 const n=g.p.n
 hud.firstElementChild.innerHTML='◇ VERTICES '+n+'<small>'+(g.drive?'FREE FIRE':n===1?'CRITICAL • COLLECT A NODE':n<3?'1D':n<6?'2D':n<13?'3D':'3D • OVERCHARGED')+'</small>'
 hud.lastElementChild.innerHTML='SCORE '+g.score.toLocaleString()+'<small>WAVE '+String(g.wave).padStart(2,'0')+(g.run?.limit?'/'+g.run.limit:'')+'</small>'
 if(g.jumped&&g.fired)$('footer').hidden=true
 }
 const scene=[mode,innerWidth,innerHeight,devicePixelRatio,profile.style,atlas.flash,atlas.motion].join('/')
 if(mode==='play'||mode==='home'||lastDraw!==scene){
 draw(g,t,mode==='hub'?'home':mode)
 lastDraw=scene
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
