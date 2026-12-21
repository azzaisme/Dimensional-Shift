// Discrete checks for the rescue, pacing and arena rules in addition to the pilot sessions.
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
registerHooks({load(url,context,next){
 if(url.endsWith('/render.js'))return {shortCircuit:true,format:'module',source:'export const colors=[],cyan=[],red=[]'}
 return next(url,context)
}})
globalThis.document={getElementById:()=>null}
globalThis.window={addEventListener(){}}
let stored=null
globalThis.localStorage={getItem:()=>stored,setItem:(key,value)=>stored=value}
const {Game}=await import('../../game/simulation.js')
const {mission,atlas}=await import('../../game/campaign.js')
const {fieldStep,cleared,decide}=await import('../../game/expedition.js')
const story=(id,stage)=>new Game({...mission('Story',id),stage,seed:113})
let g=story(0,7),p=g.p
g.change(-1)
p.safe=0
g.hit({x:1,z:1})
assert.equal(p.n,8)
assert.equal(g.rescue,30)
g.pack=g.packs;g.marks=20;g.enemies=[]
cleared(g);decide(g,0)
assert.equal(g.wave,8)
assert.equal(g.rescue,22)
const cp=structuredClone(atlas.checkpoint)
const restored=new Game(cp.run,cp)
assert.equal(restored.rescue,22)
restored.change(1-restored.p.n)
restored.p.safe=0
restored.hit({x:1,z:0})
assert.equal(restored.p.n,0)
g=story(0,15)
const boss=g.enemies[0]
for(let i=1;i<=2;i++){
 boss.hp=boss.max*(.9-.3*i)
 fieldStep(g,1/60)
 fieldStep(g,1/60)
 assert.equal(g.enemies.length,1+i*2)
}
g=story(14,3)
g.enemies=[];g.next=100
g.change(15)
for(let i=0;i<200;i++)g.step({x:1,z:0})
assert.ok(g.p.x>8,'Heavy player can escape the well')
g=story(18,1)
const gate=g.fields.find(f=>f.kind==='gate')
const target=g.fields.find(f=>f.kind==='beacon')
target.x=gate.x;target.z=gate.z
g.p.x=gate.x;g.p.z=gate.z
fieldStep(g,1/60)
assert.equal(g.p.x,gate.x)
g=story(3,1)
const rail=g.fields.find(f=>f.kind==='rail')
let max=0,min=5
for(let i=0;i<300;i++){fieldStep(g,1/60);max=Math.max(rail.span,max);min=Math.min(rail.span,min)}
assert.equal(min,0);assert.ok(max>3)
console.log('Balance checks passed')

// Isolate steering from recoil and external forces.
for(const [n,speed] of [[2,15],[9,10.6]]){
 const session=new Game()
 session.nodes=[];session.enemies=[];session.next=2;session.change(n-2)
 const p=session.p
 function velocity(x){
 const previous=p.x
 session.step({x,z:0})
 return (p.x-previous)*60
 }
 let frames=0
 do{frames++}while(velocity(1)<.9*speed&&frames<60)
 assert.ok(frames<=6)
 for(let i=0;i<15;i++)velocity(1)
 assert.ok(Math.abs(velocity(1)-speed)<.01)
 velocity(-1)
 assert.ok(velocity(-1)<0)
 console.log(n+' vertices: 90% speed in '+frames+' ticks, reversed within 2 ticks')
}

for(const [n,expectFlank] of [[3,false],[8,true]]){
 const run=story(0,2)
 run.flankReady=true
 run.enemies=run.enemies.slice(0,3)
 run.p.n=n
 fieldStep(run,1/60)
 assert.equal(run.enemies.some(e=>e.flanker),expectFlank)
 assert.equal(run.flankReady,false)
}

// Charge expires between isolated kills. Recall earns double charge.
{
 const game=new Game(),idle={x:0,z:0}
 game.nodes=[];game.enemies=[];game.next=99
 const foe=x=>({x,z:0,r:.6,y:0,dx:0,dz:0,type:1,hp:10,state:'spawn',timer:20,flash:0})
 game.damage(foe(11),10)
 for(let i=0;i<155;i++)game.step(idle)
 assert.equal(game.charge,0)
 const near=foe(2),far=foe(4)
 game.enemies=[near,far]
 game.damage(foe(1),10,true)
 game.damage(foe(1),10,true)
 assert.equal(game.charge,4)
 game.damage(foe(1),10)
 assert.ok(game.drive>0)
 game.nodes=[];game.p.n=2
 game.fire(game.p,0)
 for(let i=0;i<30;i++)game.step(idle)
 assert.equal(near.hp,4)
 assert.equal(far.hp,4)
 assert.equal(game.p.n,2)
 assert.equal(game.nodes.length,0)
 const score=game.score
 game.damage(near,10)
 assert.equal(game.score-score,750)
 for(let i=0;i<135;i++)game.step(idle)
 assert.equal(game.drive,0)
 game.damage(far,10)
 assert.equal(game.charge,0)
 game.resetChain()
 const guardian={...foe(3),type:5,hp:100}
 for(let i=0;i<5;i++)game.damage(guardian,1,true)
 assert.ok(game.drive>0)
 console.log('Overdrive charge, piercing, score, expiry and guardian recalls passed')
}
