import {atlas,worlds,origins,stats,checkpoint,settle} from './campaign.js'
import {angle,distance,tau,clamp} from './math.js'
import {play} from './audio.js'

export function embark(g,r,cp){
 g.time=r.elapsed;g.run=r;g.critical=!!cp?.critical;g.stats=new Float32Array(20)
 g.score=cp?.score||0;g.perks=cp?.perks.slice()||[]
 g.p.n=cp?.n??origins[r.origin][1];if(r.kind==="Trial"&&r.id%5===0)g.p.n=Math.min(3,g.p.n);stats(g)
 g.change(0);g.peak=cp?.peak||g.p.n
 g.wave=r.stage-1
 startWave(g)
}
function roll(g){
 const r=g.run
 r.seed=(Math.imul(r.seed,1664525)+1013904223)>>>0
 return r.seed/4294967296
}
function startWave(g){
 const r=g.run
 g.wave=r.stage
 if(['Infinite Fractal','The Void','Boss Rush'].includes(r.kind))r.chapter=r.kind==='Boss Rush'?Math.floor((g.wave-1)/2):Math.floor((g.wave-1)/5)%8
 checkpoint(g)
 g.resetChain();g.wake=[];g.nodes=[];g.shots=[];g.enemies=[];g.fx=[];g.walls=[];g.fields=[]
 Object.assign(g.p,{x:0,z:0,vx:0,vz:0,dx:0,dz:0,y:0,vy:0,safe:1.5,jump:0,cd:0})
 g.recallCD=g.armor=g.dash=0
 if(r.kind==='Story'){
 g.rescueTime=g.wave<=3?14:30+5*r.chapter
 g.rescue=r.rescueLeft||0;g.lowTime=0;g.aid=0
 if(g.wave===1)g.p.safe=5
 }
 g.p.portal=0;g.next=.48;g.local=0;g.pack=0;g.marks=0;g.rng=()=>roll(g)
 g.task=r.kind==='Story'?[[1,0,3,2,4,5],[5,3,4,1,2,5],[2,4,3,2,5,1]][r.id%3][(g.wave-1)%6]:0
 const chapter=r.chapter,kind=r.kind
 g.guardian=kind==='Boss Rush'||r.hidden||g.wave===r.limit||g.wave%15===0||(!r.limit&&g.wave%5===0)
 if(g.guardian)g.task=0
 if(kind==='Story'&&g.wave===1&&g.p.n<6){
 for(let i=0;i<4;i++)g.node({x:Math.cos(i*tau/4)*1.35,z:Math.sin(i*tau/4)*1.35})
 }
 const supply=kind==='Boss Rush'?3:(g.wave===1?8:4)+(r.origin===7?6:0)
 for(let i=0;i<supply;i++)g.node({x:Math.cos(i*2.4)*(3+i%4*2),z:Math.sin(i*2.4)*(2+i%4)})
 const storyPacks=[14,14,13,14,13,14][g.task]+(chapter>=4?1:0)+(g.wave%5===0?1:0)
 // Late sectors spend more time on hazards, so trim their reinforcement budget.
 const hazardCost=[0,1,-1,.5,1,1,1,1][chapter]
 g.packs=g.guardian?1:kind==='Story'?storyPacks-Math.floor(hazardCost+(g.wave%2===0?.5:0)):kind==='Trial'?2:3
 g.pressure=1+r.tier*.085+(kind==='Story'?chapter*.016+r.id%3*.045:chapter*.06)+(r.route===1?.32:0)+(!r.limit?g.wave*.035:0)
 for(let i=-1;i<=1;i+=2){
 const x=6*i,z=2.8*i
 if(chapter===0)g.fields.push({x,z,kind:'well',cd:0})
 if(chapter===1)g.fields.push({x,z:0,kind:'rail',i})
 if(chapter===2)g.fields.push({x,z,kind:'prism'})
 if(chapter===3)for(let j=-2;j<=2;j++)g.fields.push({x:4*i,z:j*2,kind:'plate',hp:3})
 if(chapter===6)g.fields.push({x,z,kind:'gate'})
 }
 if(chapter===4)g.fields.push({x:0,z:0,kind:'star'})
 if(chapter===5)g.fields.push({x:9,z:5,kind:'mirror',cd:2})
 if([1,3,5].includes(g.task))g.fields.push({x:8,z:-4,kind:'beacon'})
 spawnPack(g)
 if(!g.guardian)g.announce(worlds[chapter][0],objective(g))
}
export function objective(g){
 if(g.guardian)return g.bossName
 const text=['Clear the arena','Touch cyan beacons '+g.marks+'/3','Hunt the crowned elite','Hold the ring '+Math.min(8,Math.floor(g.marks))+'/8s','Survive the ambush','Escort the relay '+Math.min(18,Math.floor(g.marks))+'/18s'][g.task]
 const clock=rTime(g.run.elapsed)
 return text+' · '+g.pack+'/'+g.packs+' · '+clock
}
export function rTime(seconds){return Math.floor(seconds/60)+'m '+String(Math.floor(seconds%60)).padStart(2,'0')+'s'}
function spawnPack(g){
 g.pack++
 g.flankReady=false
 const r=g.run
 if(g.guardian){
 const variant=r.kind==='Boss Rush'?(g.wave-1)%2:+(g.wave%30===0||g.wave===r.limit)
 const idx=r.chapter*2+variant
 const id=r.hidden?(r.chapter*2+(g.wave>20?1:0)):idx
 g.bossName=r.hidden?['Afterimage','Dead Star','Selvedge','Crosswire','Blindspot','Sun Dog','Splinter','Avalanche','Aphelion','Null','Witness','Facsimile','Keyhole','Ouroboros','Second Hand','Midnight'][id]:worlds[r.chapter][6+variant]
 const hp=Math.round((r.kind==='Boss Rush'?100:r.hidden?165:variant?265:155)*g.pressure*(r.kind==="Story"?3.55-r.chapter*.13:1))
 g.enemies.push({type:5,x:0,z:-4,y:0,r:1.4,dx:0,dz:0,flash:0,hp,max:hp,state:'spawn',age:0,cycle:0,timer:1.6,volley:1.6,pattern:r.hidden?16+id:id})
 g.announce(g.bossName,r.hidden?'Unmarked guardian':'Break the core')
 return
 }
 // Commanders break up the formations. Each commander telegraphs
 // a different firing pattern and encourages players to change position.
 const command=r.kind==='Story'&&(g.pack===5||g.pack===g.packs||g.pack===8&&g.wave>4)
 if(command){
 const flank=g.pack===5||g.pack===8&&g.wave%2===0
 const x=g.p.x>0?-8:8
 const z=g.p.z>0?-4:4
 g.enemies.push({x,z,y:0,dx:0,dz:0,r:1.06,hp:Math.round((flank?40:54)*g.pressure),
 type:4,elite:true,special:flank?8:9,clock:0,fireIn:1.1,state:'move',flash:0,a:0})
 g.announce(flank?'Vanguard':'Warden',flank?'Move across its firing line':'Slip between the spirals')
 }
 g.flankReady=r.kind==="Story"&&g.wave>=2&&g.pack%3!==1
 const count=Math.min(22,5+(r.kind==='Story'?(g.wave===1?1:3):0)+Math.floor(g.wave/5)+Math.floor(g.pressure)+Number(g.task===4)*3)
 for(let i=0;i<count;i++){
 const a=(i+g.pack*.45)*tau/count
 let x=Math.cos(a)*11,z=Math.sin(a)*6.7
 // Late packs sweep in from two sides, alternating axes each wave.
 if(r.kind==='Story'&&g.pack>9&&g.pack%2===0){
 const side=i%2?1:-1,across=2*(Math.floor(i/2)+.5)/Math.ceil(count/2)-1
 const horizontal=(g.wave+g.pack/2)%2===0
 x=horizontal?side*11:across*11
 z=horizontal?across*6.7:side*6.7
 }
 if(distance({x,z},g.p)<4){x=-x;z=-z}
 const elite=i===0&&(g.task===2||r.route===1)
 let type=elite?4:Math.floor(roll(g)*Math.min(5,2+Math.floor((g.wave+r.chapter+g.pack)/2)))
 if(r.tier>=5&&i===1)type=2
 const hp=Math.ceil(([1,2,4,3,7][type]+(elite?12:0))*g.pressure*(r.kind==='Story'?1+.025*g.wave:1))
 g.enemies.push({type,x,z,y:0,dx:0,dz:0,r:elite?1.13:[.24,.48,.6,.5,.85][type],hp,elite,state:'spawn',timer:.13+i*.03,a,flash:0})
 if(i===count-1&&(g.pack%2===0||g.wave>5)){
 const e=g.enemies.at(-1)
 Object.assign(e,{special:r.chapter,clock:0,fireIn:1.8,state:'move',r:.72,type:2,hp:Math.ceil(10*g.pressure)})
 if(!atlas.seen.includes(5+r.chapter)){
 atlas.seen.push(5+r.chapter)
 g.announce(...specialists[r.chapter])
 }
 }
 const seen=g.enemies.at(-1).type
 if(!atlas.seen.includes(seen))atlas.seen.push(seen)
 }
}
export function finishRun(g,win){
 if(g.event==='victory'||g.event==='lost')return
 g.event=win?'victory':'lost'
 g.banked=settle(g,g.event)
 play(win?'up':'down')
}
export function cleared(g){
 const r=g.run
 if(g.pack<g.packs){
 spawnPack(g)
 if(g.pack===4||g.pack===7){
 const waveTask=g.task===0?'Flank the sentries':g.task===2?'Focus the crowned target':g.task===5?'Stay beside the relay':'Protect your hull'
 g.announce('Reinforcements',waveTask)
 }
 g.next=1;return
 }
 if((g.task===1&&g.marks<3)||(g.task===3&&g.marks<8)||(g.task===5&&g.marks<18))return
 if(r.kind==='Story')r.rescueLeft=Math.max(0,g.rescue-8)
 r.credits+=2+g.stats[19];r.loot+=1+(r.route===1?1:0)
 if(g.stats[18])g.change(g.stats[18])
 if(r.hidden){
 const code=r.chapter*2+(g.wave>20?1:0)
 if(!atlas.secret.includes(code))atlas.secret.push(code)
 r.loot+=6;r.hidden=false
 }
 if(g.wave===r.limit){
 if(r.kind==='Story'&&r.id===23)g.event='ending'
 else finishRun(g,true)
 return
 }
 const refunds=g.shots.filter(b=>!b.bad&&!b.reflected).length+g.nodes.filter(b=>b.spent).length
 if(refunds)g.change(refunds)
 g.shots=[];g.fx=[]
 g.queue=[]
 if(g.wave%5===0&&r.kind!=='Boss Rush')g.queue.push('route')
 if(g.wave%7===0&&r.kind!=='Boss Rush')g.queue.push('shop')
 if(g.wave===1||g.wave%2===0||g.wave%5===0)g.queue.push('mod')
 nextEvent(g)
}
export function usableMod(r,id){
 const i=id%20,condition=Math.floor(id/20)
 const trial=r.kind==='Trial'?r.id%5:-1
 if(trial===0&&([2,3,4,12,14,17,18].includes(i)||condition===2||condition===5))return false
 if(trial===1&&[2,3,4,14].includes(i))return false
 if(trial===2&&(condition===3||i===8||i===9))return false
 // No exchange remains after the last shop. Boss rush has no shops.
 if(i===19&&(r.kind==='Boss Rush'||(r.limit&&Math.floor((r.limit-1)/7)*7<=r.stage)))return false
 if(i===18&&r.stage===r.limit-1)return false
 return true
}
function nextEvent(g){
 g.event=g.queue.shift()
 if(!g.event){g.run.stage++;startWave(g);return}
 if(g.event==='mod'){
 const pool=Array.from({length:120},(_,i)=>i).filter(id=>usableMod(g.run,id))
 g.choices=[]
 const abilities=[0,1,2,3,4,5].filter(i=>!g.perks.includes(i)&&!(i===5&&g.run.kind==="Trial"&&g.run.id%5<=1))
 if(abilities.length)g.choices.push(-1-abilities[Math.floor(roll(g)*abilities.length)])
 while(g.choices.length<3)g.choices.push(pool.splice(Math.floor(roll(g)*pool.length),1)[0])
 }
}
export function decide(g,v){
 const r=g.run
 if(g.event==='ending'){
 const ending=v?'Still life':'Dawn'
 if(!atlas.ending.includes(ending))atlas.ending.push(ending)
 g.epilogue=v?'The city hangs in a single drop of light. Atlas and I take the first watch.':'The refuge opens. Thousands of footsteps turn the silence into music.'
 finishRun(g,true);return
 }
 if(g.event==='mod'){
 if(!g.choices.includes(v))return
 if(v<0)g.perks.push(-1-v)
 else r.mods.push(v)
 stats(g);g.choices=[];play('up')
 }
 if(g.event==='route'){
 if(v===3){finishRun(g,true);return}
 r.route=v;r.hidden=v===2
 if(v===0)g.change(4)
 }
 if(g.event==='shop'){
 r.credits-=v*6
 if(v===1)g.change(6)
 if(v===2)g.queue.unshift('mod')
 }
 nextEvent(g)
}
function teleport(b,gate){
 if(b.portal>0)return
 b.x=-gate.x;b.z=-gate.z;b.portal=.6
}
export function fieldStep(g,dt){
 const r=g.run,p=g.p
 r.elapsed+=dt;g.local+=dt
 stats(g)
 if(r.kind==='Story')storyPressure(g,dt)
 if(r.kind==='Trial'&&r.id%5===4&&r.elapsed>=300&&!(g.wave===r.limit&&!g.enemies.length)){finishRun(g,false);return}
 if(p.portal&&!g.fields.some(f=>f.kind==='gate'&&distance(p,f)<1.05))p.portal=0
 if(r.chapter===7&&Math.floor(g.local/2.5)>Math.floor((g.local-dt)/2.5))
 g.fields.push({kind:'echo',x:p.x,z:p.z,cd:1.15})
 if(r.tier>=10&&Math.floor(g.local/4)>Math.floor((g.local-dt)/4))g.fields.push({kind:'echo',x:p.x,z:p.z,cd:1})
 for(const f of g.fields){
 const d=distance(f,p)
 f.cd=(f.cd||0)-dt
 if(f.kind==='beacon'&&g.task===5){
 f.x=Math.cos(g.marks*.41)*8;f.z=Math.sin(g.marks*.82)*4.3
 if(d<1.65)g.marks+=dt
 if(g.marks>=18)f.dead=true
 }else if(f.kind==='beacon'&&d<1.55){
 if(g.task===1){g.marks++;f.x=-f.x;f.z=roll(g)*10-5;play('node')}
 else g.marks+=dt
 if(g.marks>=(g.task===1?3:8))f.dead=true
 }
 if(f.kind==='well'&&d<1&&f.cd<=0){g.node(f,2).renewable=true;g.node(f,3).renewable=true;f.cd=8}
 if(f.kind==='rail'){
 f.x=f.i*(6+Math.sin(g.local*.95)*3)
 // Retract before reversing. Players get a clear crossing window.
 f.span=3.9*clamp((Math.cos(g.local*1.5)+.4)*2,0,1)
 if(Math.abs(p.x-f.x)<.3&&Math.abs(p.z)<f.span&&f.cd<=0){
 g.hit(f);f.cd=3
 }
 }
 if(f.kind==='plate'&&d<1.05&&p.y<.4){
 const a=angle(f,p);p.x=f.x+Math.cos(a)*1.06;p.z=f.z+Math.sin(a)*1.06
 }
 if(f.kind==='star'){const pull=(g.enemies.length?.21:.05)/(d+.4);p.dx-=p.x*pull;p.dz-=p.z*pull}
 if(f.kind==='mirror'){
 f.x=-p.x;f.z=-p.z
 if(f.cd<=0){g.fire(f,angle(f,p),true);f.cd=1.2}
 }
 if(f.kind==='gate'){
 f.dormant=g.fields.some(target=>target.kind==='beacon'&&distance(f,target)<3)
 if(!f.dormant&&d<1)teleport(p,f)
 }
 if(f.kind==='echo'&&f.cd<=0){g.blast(f,1.75);f.dead=true}
 }
 g.fields=g.fields.filter(f=>!f.dead)
}
export function fieldShot(g,b,extra){
 b.portal=(b.portal||0)-1/60
 for(const f of g.fields){
 if(f.dead)continue
 const d=distance(f,b)
 if(f.kind==='rail'&&Math.abs(b.x-f.x)<.32&&Math.abs(b.z)<f.span&&b.portal<=0){b.dx*=-1;b.portal=.12}
 if(f.kind==='gate'&&!f.dormant&&d<1)teleport(b,f)
 if(f.kind==='star'){b.dx-=b.x*.13/(d+.5);b.dz-=b.z*.13/(d+.5)}
 if(f.kind==='plate'&&d<.89){
 if(!b.bad&&--f.hp<=0){f.dead=true;g.node(f,3)}
 b.life=0;b.blocked=true
 }
 if(f.kind==='prism'&&!b.bad&&!b.split&&d<1){
 b.split=true
 for(const angleOffset of [-.45,.45]){
 const a=Math.atan2(b.dz,b.dx)+angleOffset
 extra.push({...b,hits:b.hot?new Set():b.hits,dx:Math.cos(a)*21,dz:Math.sin(a)*21,reflected:true})
 }
 }
 }
}

// Chapter specialists share the base enemies' collision model.
export const specialists=[
 ['Shepherd','Protects nearby enemies. Destroy the marked carrier first.'],
 ['Shuttle','Slides between the rails and shoots down the lane.'],
 ['Splitter','Fires a three-way fan from the nearest prism.'],
 ['Quarry','Repairs nearby fractured plates and fires stone rings.'],
 ['Orbiter','Circles the star, firing along the tangent.'],
 ['Imposter','Moves opposite you and copies your shots.'],
 ['Courier','Folds across the arena before attacking.'],
 ['Historian','Marks where you were, then detonates the memory.']
]
export function specialistStep(g,e,dt){
 const b=e.special,player=g.p
 e.clock+=dt;e.fireIn-=dt;e.flash-=dt
 const a=e.clock
 const pursue=angle(e,player)
 if(b===8||b===9){
 e.x+=Math.cos(pursue+Math.sin(a*2))*2.25*dt
 e.z+=Math.sin(pursue+Math.sin(a*2))*2.25*dt
 if(e.fireIn<=0){
 if(b===8){
 for(let i=-2;i<=2;i++)g.fire(e,pursue+i*.16,true)
 e.fireIn=1.25
 }else{
 for(let i=0;i<3;i++)g.fire(e,a*1.7+i*tau/3,true)
 e.fireIn=.38
 }
 }
 return
 }
 if(b===1){e.x=6+3*Math.sin(g.local*.95);e.z=5*Math.sin(a*1.4)}
 else if(b===4){e.x=7*Math.cos(a);e.z=5*Math.sin(a)}
 else if(b===5){e.x-=(player.dx+player.vx)*dt*.6;e.z-=(player.dz+player.vz)*dt*.6}
 else if(b===2){e.x=6*Math.sign(e.x||1);e.z=2.8*Math.sign(e.x)}
 else{e.x+=dt*1.1*Math.cos(pursue+1);e.z+=dt*1.1*Math.sin(pursue+1)}
 if(e.fireIn<=0){
 e.fireIn=2.25
 if(b===6){e.x=-e.x;e.z=-e.z}
 if(b===7)g.fields.push({kind:'echo',x:player.x,z:player.z,cd:1.2})
 else if(b===3){
 const plate=g.fields.find(f=>f.kind==='plate'&&f.hp<3)
 if(plate)plate.hp=3
 for(let i=0;i<8;i++)g.fire(e,i*tau/8,true)
 }else if(b===4)g.fire(e,a+Math.PI/2,true)
 else if(b===1){g.fire(e,Math.PI/2,true);g.fire(e,-Math.PI/2,true)}
 else if(b===2)for(let i=-1;i<=1;i++)g.fire(e,pursue+.35*i,true)
 else g.fire(e,angle(e,player),true)
 }
 e.x=clamp(e.x,-12,12);e.z=clamp(e.z,-7,7)
}

// Give a stranded player a way back into combat without stalling the encounter.
function storyPressure(g,dt){
 const p=g.p
 g.rescue=Math.max(0,g.rescue-dt)
 g.lowTime=p.n<=2?g.lowTime+dt:0
 if(g.lowTime>.48+g.run.chapter*.045){
 g.lowTime=0
 if(p.n===1&&g.recallCD<=0)g.recall()
 if(p.n<=2){
 const a=angle(p,{x:0,z:0})
 if(!g.nodes.some(n=>distance(n,p)<1)){
 const b=g.node({x:p.x+Math.cos(a),z:p.z+Math.sin(a)})
 b.renewable=true;b.age=.2
 }
 }
 }
 g.aid=Math.max(0,g.aid-dt)
 // A second angle of attack while the player is cleaning up the formation.
 if(g.flankReady&&g.enemies.length>0&&g.enemies.length<=3){
 g.flankReady=false
 // A player already down to a flat shape needs space to reclaim ammo.
 if(p.n<6)return
 const side=p.x>0?-1:1
 const count=g.wave<10?3:g.wave<20?4:5
 for(let i=0;i<count;i++){
 const x=side*(10.5+Math.sin(i)),z=(i/(count-1)-.5)*11
 const type=i===0?2:i===count-1?3:1
 g.enemies.push({type,x,z,y:0,dx:0,dz:0,r:type===2?.6:.5,hp:Math.ceil((type===2?6:3)*g.pressure),state:'spawn',timer:.24+i*.045,a:angle({x,z},p),flash:0,flanker:true})
 }
 }
 if(!g.guardian)return
 const e=g.enemies.find(o=>o.type===5)
 if(!e)return
 const stage=e.hp<e.max/3?2:e.hp<e.max*2/3?1:0
 if(stage>(e.phase||0)){
 e.phase=stage
 for(const side of [-1,1]){
 const x=side*9,z=stage===1?4:-4
 g.enemies.push({x,z,y:0,dx:0,dz:0,type:stage===1?2:1,r:.65,hp:14,elite:true,state:'spawn',timer:.7,a:0,flash:0})
 g.node({x:x/2,z:z/2})
 }
 g.announce(stage===1?'Guardian reinforcements':'Final assault',stage===1?'Break the turrets':'Dodge the darts')
 }
}
