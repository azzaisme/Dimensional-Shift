import {validateProfile} from './validation.js'
import {specialists,rTime} from './expedition.js'
import {atlas,worlds,honors,titleOf,origins,studies,research,price,trials,modes,foes,stamp,two,modText} from './campaign.js'
import {save,storageStatus,profile,upgrades} from './progress.js'
const hub=document.querySelector('#nexus')
let pageName='Campaign',sector=Math.min(7,Math.floor(atlas.clear/3)),callbacks=[],launchFromHub,leave
const pages=['Campaign','Forms','Research','Trials','Endgame','Archive','Settings']
function btn(body,fn,css='',disabled=false){
 const idx=callbacks.push(fn)-1
 return '<button class="'+css+'" data-action="'+idx+'" '+(disabled?'disabled':'')+'>'+body+'</button>'
}
hub.onclick=e=>{
 const b=e.target.closest('button')
 if(b&&!b.disabled)callbacks[b.dataset.action]?.()
}
function showHub(html){
 const focused=hub.contains(document.activeElement)?document.activeElement:null
 const scroll=hub.scrollTop
 hub.hidden=false;hub.innerHTML=html
 const replacement=focused&&hub.querySelector('[data-action="'+focused.dataset.action+'"]')
 if(replacement&&!replacement.disabled&&replacement.classList.contains('tile')&&replacement.querySelector('strong')?.textContent===focused.querySelector('strong')?.textContent){
 hub.scrollTop=scroll;replacement.focus({preventScroll:true})
 }else{
 hub.scrollTop=0
 const target=hub.querySelector('.tabs .active')||hub.querySelector('button:enabled')
 if(focused)target?.focus({preventScroll:true})
 }
}
const label=t=>'<em>'+t+'</em>'
const card=(name,desc,fn,tag='',disabled=false,css='')=>btn(label(tag)+'<strong>'+name+'</strong><span>'+desc+'</span>',fn,'tile '+css,disabled)
function orb(){
 let nodes='',links=''
 for(let i=0;i<8;i++){
 const a=(i-2)*Math.PI/4,x=50+38*Math.cos(a),y=50+38*Math.sin(a),open=atlas.clear>=i*3
 links+='<path d="M50 50 L'+x+' '+y+'" stroke="'+(open?worlds[i][1]:'#35445a')+'"/>'
 nodes+=btn('<b>'+two(i+1)+'</b>',()=>{sector=i;paint()},'planet '+(i===sector?'current ':'')+(open?'':'dormant')).replace('data-action','style="left:'+x+'%;top:'+y+'%;--planet:'+worlds[i][1]+'" aria-label="'+worlds[i][0]+'" data-action')
 }
 const sides=3+Math.floor(atlas.clear/3)
 let gems=''
 for(let i=0;i<sides;i++){
 const a=i*2*Math.PI/sides,x=50+14*Math.cos(a),y=50+14*Math.sin(a)
 gems+='<path d="M50 30 L'+x+' '+y+' L50 70 Z M30 50 L'+x+' '+y+' L70 50" />'
 }
 return '<div class="orbit"><svg viewBox="0 0 100 100"><g stroke-width=".22">'+links+'</g><g stroke="var(--accent)" stroke-width=".2" opacity=".44"><circle cx="50" cy="50" r="38"/><circle cx="50" cy="50" r="28" stroke-dasharray=".4 1.2"/><circle cx="50" cy="50" r="46" stroke-dasharray="8 3 1 5"/></g><g class="heart" stroke="var(--accent)" stroke-width=".34" fill="var(--accent)" fill-opacity=".055">'+gems+'</g></svg>'+nodes+'</div>'
}
function deploy(kind,id){
 if(atlas.checkpoint){
 callbacks=[]
 showHub('<article>'+label('One expedition is suspended')+'<h2>Replace checkpoint?</h2><p>Starting a new expedition discards the suspended run and its unbanked cores. Research and completed missions stay saved.</p>'+btn('KEEP SAVE',paint,'prime')+btn('REPLACE & LAUNCH',()=>launchFromHub(kind,id),'quiet')+'</article>')
 }else launchFromHub(kind,id)
}
function paint(){
 callbacks=[]
 const w=worlds[sector],open=atlas.clear>=sector*3,cp=atlas.checkpoint
 let html='<header><div><b>◇ &nbsp; THE NEXUS</b>'+label(two(atlas.clear)+' / 24 RESTORED')+'</div><div>'+label(storageStatus==='Local save'?'LOCAL SAVE':'SESSION ONLY')+'<b>◈ '+atlas.cores+' CORES</b>'+btn('×',leave,'close')+'</div></header>'
 html+='<div class="tabs">'+pages.map(name=>btn(name,()=>{pageName=name;paint()},name===pageName?'active':'')).join('')+'</div>'
 if(pageName==='Campaign'||pageName==='Trials'||pageName==='Archive'){
 html+='<div class="map"><div>'+orb()+'<center>'+label('CHAPTER MAP · '+origins[atlas.origin][0]+' EQUIPPED')+'</center></div><div>'+label('CHAPTER '+two(sector+1)+(open?'':' · LOCKED'))+'<h2>'+w[0]+'</h2><p>'+w[2]+'</p>'
 if(pageName==='Campaign'){
 if(cp)html+=btn('▶ &nbsp; RESUME '+cp.run.kind.toUpperCase()+' · WAVE '+cp.run.stage,()=>launchFromHub('resume'),'prime')
 for(let j=0;j<3;j++){
 const id=sector*3+j,locked=atlas.clear<id
 html+=card(w[3+j],locked?'Clear '+titleOf(id-1)+' to unlock':w[8+j],()=>deploy('Story',id),two(j+1)+' / '+(locked?'LOCKED':id<atlas.clear?'RESTORED':'LAUNCH →'),locked,id===atlas.clear?'featured':'')
 }
 }else if(pageName==='Trials'){
 trials.forEach(([name,desc],i)=>{const id=sector*5+i;html+=card(name,desc,()=>deploy('Trial',id),atlas.won.includes(id)?'CLEARED':'10 WAVES',!open)})
 }else{
 for(let j=0;j<3;j++)html+='<p>'+ (atlas.clear>sector*3+j?w[8+j]:'◇ Undiscovered log')+'</p>'
 html+=label('HIDDEN ENCOUNTERS · '+atlas.secret.filter(i=>Math.floor(i/2)===sector).length+' / 2')+'<p>Follow the unmarked signal after waves 10 and 20.</p>'
 }
 html+='</div></div>'
 if(pageName==='Archive')html+='<h3>CAMPAIGN ACHIEVEMENTS · '+honors().filter(h=>h[1]).length+' / 16</h3><div class="catalog">'+honors().map(([text,done])=>'<span class="'+(done?'earned':'')+'">'+(done?'◆ ':'◇ ')+text+'</span>').join('')+'</div><h3>FIELD NOTES</h3><div class="catalog">'+[...foes,...specialists].map(([name,hint],i)=>'<div class="tile">'+(atlas.seen.includes(i)?'<strong>'+name+'</strong><span>'+hint+'</span>':'Unknown signal')+'</div>').join('')+'</div><p>'+atlas.ending.join(' · ')+'</p>'
 }else if(pageName==='Research'){
 html+='<h2>Research</h2><p>Permanent upgrades apply to every expedition except the daily anomaly.</p><div class="catalog">'+studies.map(([name,d,v],i)=>card(name,'+'+v+(i===8?' ':'% ')+d+' per rank',()=>{research(i);paint()},atlas.levels[i]+'/6 · '+(atlas.levels[i]===6?'MAX':price(i)+' CORES'),atlas.levels[i]===6||atlas.cores<price(i))).join('')+'</div>'
 }else if(pageName==='Forms'){
 html+='<h2>Starting forms</h2><div class="catalog">'+origins.map(([name,n,d],i)=>card(name,n+' vertices · '+d,()=>{atlas.origin=i;save();paint()},i===atlas.origin?'EQUIPPED':i*2>atlas.clear?'RESTORE '+i*2+' MISSIONS':'EQUIP',i*2>atlas.clear,i===atlas.origin?'featured':'')).join('')+'</div>'
 }else if(pageName==='Endgame'){
 html+='<h2>Beyond the campaign</h2><div class="catalog">'+modes.map(([name,d],i)=>card(name,d,()=>deploy(name),i===0?'TIER '+Math.min(20,atlas.tier+1):i===2?stamp()+' · BEST '+(atlas.best[stamp()]||0):'BEST '+(atlas.best[name]||0),!i&&atlas.clear<24)).join('')+'</div>'
 }else{
 html+='<h2>Settings</h2><div class="catalog">'+[['motion','Camera shake'],['flash','Impact flashes'],['contrast','High contrast'],['assist','Aim assist']].map(([k,n])=>card(n,'Toggle',()=>{atlas[k]=!atlas[k];save();paint()},atlas[k]?'ON':'OFF')).join('')+card('Camera','Auto follows your shape. V switches views in combat.',()=>{atlas.camera=atlas.camera==='2D'?'3D':atlas.camera==='3D'?'Auto':'2D';save();paint()},atlas.camera||'Auto')+card('Master volume','Cycle from 0 to 100%',()=>{atlas.volume=atlas.volume>=100?0:Math.min(100,atlas.volume+10);save();paint()},atlas.volume+'%')+card('Export save','Download a portable JSON backup.',()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(profile)],{type:'application/json'}));a.download='Shape-Up-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 },'BACKUP')+card('Restore save','Load a previously exported backup.',importSave,'IMPORT')+'</div><p>Controller · left stick moves, right stick aims, RT fires, A jumps or dashes, X recalls, Y switches view, Start pauses. Use the D-pad and A in menus.</p>'
 }
 hub.style.setProperty('--accent',w[1]);showHub(html)
}
function importSave(){
 const file=document.createElement('input');file.type='file';file.accept='.json'
 file.onchange=async()=>{
 if(!file.files[0])return
 try{
 const data=validateProfile(JSON.parse(await file.files[0].text())),a=data.atlas
 if(!a)throw Error()
 if(confirm('Replace current progress with this backup?')){
 if(!save(data)){alert('The backup could not be saved. Current progress was kept.');return}
 Object.assign(profile,data)
 for(const k of Object.keys(atlas))delete atlas[k]
 Object.assign(atlas,a);profile.atlas=atlas;sector=Math.min(7,Math.floor(atlas.clear/3));paint()
 }
 }catch{alert('This file is not a compatible Shape Up save.')}
 }
 file.click()
}
export function nexus(onLaunch,onLeave){
 launchFromHub=onLaunch;leave=onLeave;sector=Math.min(7,Math.floor(atlas.clear/3));pageName='Campaign';paint()
}
export function interlude(g,act){
 callbacks=[]
 const r=g.run,w=worlds[r.chapter]
 const pick=(name,desc,tag,v)=>card(name,desc,()=>act(v),tag)
 let title='',items='',story=''
 if(g.event==='mod'){
 title='Choose an upgrade'
 items=g.choices.map((id,i)=>pick(...(id<0?upgrades[-id-1]:modText(id)),'0'+(i+1)+' · '+(id<0?'ABILITY':'STACKABLE'),id)).join('')
 }else if(g.event==='route'){
 title='Choose your path'
 story=r.kind==='Story'?[w[8+r.id%3],w[2],'Atlas has found a second way through. A guardian stands between us and the next signal.','The refuge can hear us again. A second signal is coming from somewhere beneath the arena.','One guardian remains. The cores we carry can rebuild the Nexus.'][g.wave/5-1]:w[2]
 items=pick('Sanctuary','Recover four vertices and take the sheltered route.','RECOVERY',0)+pick('Hunting ground','Elite enemies guard five extra cores.','DANGER',1)
 if([10,20].includes(g.wave))items+=pick('Unmarked signal','An unknown guardian waits beyond the gate.','SECRET',2)
 if(r.kind==='The Void')items+=pick('Extract','Bank '+r.loot*Math.ceil(g.wave/5)+' cores and leave.','END RUN',3)
 }else if(g.event==='shop'){
 title='Exchange'
 story=r.credits+' credits available. Credits expire when the expedition ends.'
 items=card('Repair','Restore six vertices.',()=>act(1),'6 CREDITS',r.credits<6)+card('New technology','Choose another upgrade.',()=>act(2),'12 CREDITS',r.credits<12)+pick('Move on','Keep the credits.','FREE',0)
 }else if(g.event==='ending'){
 title='One last choice'
 items=pick('Open the refuge','Let the city live in an uncertain future.','RELEASE',0)+pick('Hold the moment','Keep the last perfect second alive.','PRESERVE',1)
 }else{
 title=g.event==='victory'?'Expedition complete':'Signal lost'
 story=g.epilogue||(g.event==='victory'&&r.kind==='Story'?w[8+r.id%3]:null)||'Return to the Nexus to equip a new form or invest your cores.'
 items=pick('Return to Nexus',g.score.toLocaleString()+' points · Wave '+g.wave+' · '+rTime(g.run.elapsed),'+'+g.banked+' CORES',0)
 }
 showHub('<article>'+label(w[0]+' · '+r.kind+' · WAVE '+g.wave)+'<h2>'+title+'</h2><p>'+story+'</p><div class="catalog">'+items+'</div></article>')
}
