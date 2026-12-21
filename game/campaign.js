import {profile,save} from './progress.js'

// Each chapter carries its own travel log, field rule, and guardian pair.
export const worlds=[
 ['The Origin','#60eeff','Touch the bright wells to release loose vertices.','First Light','The Lost Signal','Anchor Point','The Surveyor','The Architect',
 'There was no sky when I woke. Just a line, and a voice counting to two.','A second pulse answers from beyond the wells. It knows my name.','The voice calls itself Atlas. It built a refuge inside the last surviving point.'],
 ['The Lattice','#ab97ff','Jump the rails or cross when they retract. Active rails reflect shots.','Warp Thread','Live Wire','The Loom','Spindle','The Weaver',
 'Atlas asks me to bind the loose ends of space. Something is already pulling them taut.','The wires carry memories of people waiting inside the refuge.','Each knot is a door. Behind the last one I hear a city breathing.'],
 ['The Prism','#ff86d8','Fire through prisms to split your shots into fans.','Rose Window','Spectrum','Whiteout','Iris','The Lens',
 'The city is a single beam of light. The prism scatters its streets.','I can see eight copies of the same window, each with a different face.','For one instant the colors align. Atlas was once one of us.'],
 ['The Fracture','#ff9258','Shoot the broken plates to clear paths and free their cores.','Fault Line','Aftershock','Rift Heart','Chisel','The Mason',
 'We broke the world ourselves to stop the refuge collapsing.','Each broken plate holds a recording of the same evacuation.','The last recording ends with my voice telling Atlas to seal the gate.'],
 ['The Singularity','#cb85ff','Gravity curves your path and bends every projectile.','Event Horizon','Deep Orbit','The Still Point','Perihelion','The Devourer',
 'A dark star feeds on all the weight we left behind.','Time slows until I can hear the first two notes of a song.','I remember the rest. It is the code that opens the gate.'],
 ['The Mirror','#50ffc6','A hostile reflection copies your position and fires back.','Silver Lake','Doppelgänger','Negative Space','Echo','The Twin',
 'Someone across the glass is playing my song backwards.','My reflection is the part of me that stayed behind.','The glass gives way. For the first time I carry two shadows.'],
 ['The Impossible','#ffe371','Cross either violet gate to emerge at its partner. Shots travel too. Gates close near objectives.','Side Door','Inside Out','No Exit','The Locksmith','Möbius',
 'The gate opens on its own hinge. The room inside contains the city.','The shortest path home now passes through every point I have ever been.','Atlas says the last door opens only from tomorrow.'],
 ['The Fourth Dimension','#fc749c','Time pulses slow hostile fire. Your past positions erupt after a delay.','Yesterday','The Long Second','Tomorrow','The Hour Hand','The Tesseract',
 'I can see the moment we broke the world. I can still change it.','Atlas offers me the old city, frozen forever at the instant before the fall.','The refuge opens. The people inside take their first step into a world that can change.']
]
export const origins=[
 ['Vector',2,'Recall recharges sooner.'],['Scout',3,'Faster movement.'],['Bulwark',4,'Longer invulnerability.'],['Satellite',5,'Wider pickup field.'],['Lancer',6,'Faster slams.'],['Conductor',7,'Stronger recall.'],['Bastion',9,'Armor recharges sooner.'],['Spark',1,'Large starting cache and double shot damage.'],['Drifter',3,'Very low recoil.'],['Anchor',8,'Wider slams.'],['Comet',4,'Quicker shots.'],['Nova',13,'Explosive opening form.']
]
export const studies=[
 ['Propulsion','Movement speed',3],['Capacitor','Recall speed',5],['Polarity','Pickup radius',5],['Stabilizer','Recoil reduction',6],['Pulse','Slam radius',4],['Shield','Hit protection',5],['Emitter','Fire rate',3],['Recovery','Jump recharge',4],['Hull','Vertex capacity',1],['Lens','Shot speed',4]
]
export const trials=[
 ['Needle','Stay at three vertices or fewer.'],['Grounded','No jumps or slams.'],['Exile','Recall is disabled.'],['Glass','Hits cost three extra vertices.'],['Haste','Clear ten waves in five minutes.']
]
export const modes=[
 ['Ascension','Clear the campaign to start 20 increasingly dangerous tiers.'],
 ['Infinite Fractal','Endless shifting worlds. Every sector adds pressure.'],
 ['Daily Anomaly','A fixed UTC seed and equal starting gear. Local high score.'],
 ['Boss Rush','Face all 16 guardians with limited supplies.'],
 ['The Void','Extract after each sector or risk the haul for a multiplier.']
]
export const foes=[['Mote','Fragile sparks. Run through them as a polygon.'],['Dart','Watch the aim line and move sideways.'],['Bastion','Break its radial volleys with a slam.'],['Thief','Steals spent shards. Recall before it reaches them.'],['Monolith','Jump when the red ring appears.']]
export const emptyAtlas=()=>({version:1,clear:0,cores:0,levels:Array(10).fill(0),origin:0,won:[],secret:[],seen:[],tier:0,best:{},checkpoint:null,camera:"Auto",motion:true,flash:true,assist:false,contrast:false,volume:70,ending:[],builds:0})
export const atlas=profile.atlas={...emptyAtlas(),...profile.atlas}
export const stamp=()=>new Date().toISOString().slice(0,10)
export const two=n=>String(n).padStart(2,'0')
export const worldOf=id=>worlds[Math.floor(id/3)]
export const titleOf=id=>worldOf(id)[3+id%3]
export const price=i=>3+atlas.levels[i]*2
export function research(i){
 if(atlas.levels[i]>=6||atlas.cores<price(i))return
 atlas.cores-=price(i);atlas.levels[i]++;save()
}
export function mission(kind,id=0){
 const daily=kind==='Daily Anomaly'
 const seed=daily?Number(stamp().replaceAll('-','')):Math.floor(Math.random()*2**31)
 const chapter=kind==='Trial'?Math.floor(id/5):kind==='Story'?Math.floor(id/3):seed%8
 const limit={'Story':30,'Trial':10,'Boss Rush':16,'Daily Anomaly':15,'Ascension':25}[kind]||0
 return {kind,id,seed,chapter,limit,day:stamp(),origin:daily?0:atlas.origin,levels:daily?Array(10).fill(0):[...atlas.levels],
 tier:kind==='Ascension'?Math.min(20,atlas.tier+1):0,route:0,elapsed:0,stage:1,loot:0,credits:0,mods:[],hidden:false,echoes:0,revives:0}
}
export function checkpoint(g){
 const r=g.run
 atlas.checkpoint={run:structuredClone(r),n:g.p.n,critical:!!g.critical,peak:g.peak,score:g.score,perks:[...g.perks]}
 save()
}
export function settle(g,outcome){
 const r=g.run,win=outcome==='victory'
 let gain=r.kind==='The Void'?(win?r.loot*Math.ceil(r.stage/5):0):r.loot+(win?6:0)
 if(win&&r.kind==='Story'&&atlas.clear===r.id){atlas.clear++;gain+=8}
 if(win&&r.kind==='Trial'&&!atlas.won.includes(r.id)){atlas.won.push(r.id);gain+=5}
 if(win&&r.kind==='Ascension')atlas.tier=Math.max(atlas.tier,r.tier)
 const label=r.kind==='Daily Anomaly'?r.day:r.kind
 if(win&&r.kind==='Boss Rush')atlas.rush=true
 if(win&&r.kind==='The Void')atlas.extracted=true
 if(win&&r.kind==='Daily Anomaly')atlas.daily=true
 if(r.kind!=='Story'&&r.kind!=='Trial'&&(win||r.kind!=='Daily Anomaly'))atlas.best[label]=Math.max(atlas.best[label]||0,g.score)
 atlas.cores+=gain;atlas.checkpoint=null;save()
 return gain
}
// Twenty effects with six activation conditions. Repeated selections stack.
export const traits=[
 ['Stride','speed',10],['Beacon','pickup radius',18],['Spring','jump recharge',15],['Impact','slam damage',25],
 ['Reach','slam radius',13],['Rush','fire rate',12],['Counterweight','recoil reduction',22],['Current','shot velocity',15],
 ['Capacitor','recall recharge',15],['Fang','return damage',30],['Shell','hit protection',15],['Lance','shot damage',18],
 ['Reservoir','vertex capacity',2],['Salvage','score',25],['Quake','slam knockback',30],['Veil','enemy shot slowdown',10],
 ['Fuse','pickup lifespan',25],['Ward','armor recharge',20],['Echo','recovery on wave clear',1],['Bounty','merchant credits',1]
]
export const triggers=[['Steady','Always'],['Lean','At 5 vertices or fewer'],['Solid','While 3D'],['Hot','During recall cooldown'],['Surge','While protected'],['Full','At 9+ vertices']]
// Restrict Lean bonuses for 3D-only abilities to their lightest usable form.
function leanLimit(i){
 if(i===17)return 9
 if([2,3,4,14].includes(i))return 6
 if(i===12)return 16
 return 5
}
export function modText(id){
 const [name,desc,value]=traits[id%20],k=Math.floor(id/20)
 return [triggers[k][0]+' '+name,(k===1?'At '+leanLimit(id%20)+' vertices or fewer':triggers[k][1])+' · +'+value*(k?2:1)+([12,18,19].includes(id%20)?' ':'% ')+desc]
}
export function stats(g){
 const r=g.run,p=g.p
 const a=g.stats||new Float32Array(20);a.fill(0);g.stats=a
 if(!r)return
 const on=[true,p.n<=5,p.n>=6,g.recallCD>0,p.safe>0,p.n>=9]
 for(const id of r.mods){
 const i=id%20,k=Math.floor(id/20)
 if(k===1?p.n<=leanLimit(i):on[k])a[i]+=traits[i][2]*(k?2:1)
 }
 const map=[0,8,1,6,4,10,5,2,12,7]
 r.levels.forEach((v,i)=>a[map[i]]+=studies[i][2]*v)
 const stat=[8,0,10,1,2,9,17,11,6,4,5,13][r.origin]
 a[stat]+=[25,16,28,38,35,50,60,100,80,30,22,10][r.origin]
}

export function honors(){
 return [...worlds.map((w,i)=>['Restore '+w[0],atlas.clear>=(i+1)*3]),
 ['Both futures',atlas.ending.length===2],['Deep survey',atlas.secret.length===16],
 ['Trial master',atlas.won.length===40],['Perfect ascent',atlas.tier===20],
 ['Fully restored',atlas.levels.every(v=>v===6)],['Daybreak',atlas.daily],
 ['Escape velocity',atlas.extracted],['Guardian slayer',atlas.rush]]
}
