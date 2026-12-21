// Node 24. Run production fixed-step combat with only graphics/audio/storage disconnected.
import {registerHooks} from 'node:module'
registerHooks({load(url,context,next){
 if(url.endsWith('/render.js'))return {shortCircuit:true,format:'module',source:'export const colors=[],cyan=[],red=[]'}
 return next(url,context)
}})
globalThis.document={getElementById:()=>null}
globalThis.window={addEventListener(){}}
let store=null
globalThis.localStorage={getItem:()=>store,setItem:(key,value)=>store=value}
const {Game}=await import('../../game/simulation.js')
const {mission,modText}=await import('../../game/campaign.js')
const {upgrades}=await import('../../game/progress.js')
const {decide}=await import('../../game/expedition.js')
const [name,...missions]=process.argv.slice(2)
const {default:pilot,choose}=await import('./'+name+'.mjs')
function run(id){
 const r=mission('Story',id)
 r.seed=Number(process.env.SEED||113)
 // Optional sensitivity run with research and unlocked starting gear.
 if(process.env.RESEARCH){
 r.levels.fill(Number(process.env.RESEARCH))
 r.origin=Number(process.env.ORIGIN||0)
 }
 let seed=543+id
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const g=new Game(r),memory={}
 let drives=0,hits=0,critical=0,full=0,shots=0,recalls=0,decisions=0,low=0,real=0,boss=0,idle=0,slow=0
 const times=[],perks=[]
 const hit=g.hit.bind(g)
 g.hit=(...args)=>{const n=g.p.n;hit(...args);if(g.p.n<n)hits++}
 const fire=g.fire.bind(g)
 g.fire=(...args)=>{if(!args[2])shots++;fire(...args)}
 for(let tick=0;tick<60*60*60&&g.p.n;){
 if(g.event){
 if(['victory','lost'].includes(g.event))break
 const values=g.event==='mod'?g.choices:[0,1,2]
 const options=g.event==='mod'?values.map(i=>i<0?upgrades[-i-1][0]:modText(i)[0]):g.event==='route'?['Sanctuary','Hunting ground',...[10,20].includes(g.wave)?['Unmarked signal']:[]]:g.event==='shop'?['Move on',...r.credits>=6?['Repair']:[],...r.credits>=12?['New technology']:[]]:['Release','Preserve']
 const i=choose?.({event:g.event,options,random})??0
 if(!options[i])throw Error('Option unavailable: '+i+' of '+options)
 decisions++;perks.push(options[i]);decide(g,values[i]);continue
 }
 const {p,enemies,nodes,shots:bullets,fields,wave,pack}=g
 const input=pilot({tick,random,memory,p,enemies,nodes,shots:bullets,fields,wave,pack})
 g.aim=input.aim??0
 if(input.recall&&g.recallCD<=0)recalls++
 if(p.n===1)critical++
 if(p.n<6)low++
 if(p.n>=13)full++
 if(g.guardian)boss++
 if(!enemies.length)idle++
 const elapsed=1/60
 real+=elapsed
 const before=g.drive
 g.step({x:0,z:0,...input})
 if(g.drive>before)drives++
 if(!Number.isFinite(g.p.x+g.p.z+g.aim))throw Error('Nonfinite inputs')
 if(g.event||g.wave!==wave)times[wave-1]=Math.round(r.elapsed)
 tick++
 }
 const pct=n=>Math.round(n/(60*r.elapsed)*1000)/10
 const min=n=>+(n/60).toFixed(2)
 const result={name,id,seed:Number(process.env.SEED||113),research:r.levels[0],origin:r.origin,outcome:g.event==='victory'?'win':!g.p.n?'death':'timeout',wave:g.wave,pack:g.pack,minutes:min(r.elapsed),withSlowMo:min(real),decisions,hits,criticalPct:pct(critical),under6Pct:pct(low),overchargePct:pct(full),bossSec:Math.round(boss/60),emptySec:Math.round(idle/60),shots,recalls,drives,endHull:g.p.n}
 if(process.env.DETAIL)Object.assign(result,{times,perks})
 console.log(JSON.stringify(result))
}
for(const id of missions)run(Number(id))
