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
