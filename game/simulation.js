import {stats,atlas} from "./campaign.js"
import {embark,fieldStep,fieldShot,cleared,specialistStep} from './expedition.js'
import {profile,medals,upgrades,forms,form,save} from './progress.js'
import {clamp,angle,distance,tau,mix} from './math.js'
import {wave,think} from './ai.js'
import {play} from './audio.js'
import {colors,cyan,red} from './render.js'
const dt=1/60
function impulse(o,a,s){o.dx+=Math.cos(a)*s;o.dz+=Math.sin(a)*s}
function drift(o,drag){
 for(let [k,l] of [['x',13],['z',8]]){
 let v='d'+k
 o[k]+=(o[v]+(o["v"+k]||0))*dt;o[v]*=drag
 if(Math.abs(o[k])>l-o.r){o[k]=Math.sign(o[k])*(l-o.r);o[v]*=-.56}
 }
}
export class Game{
 constructor(run=null,cp=null){
 this.p={x:0,z:0,dx:0,dz:0,y:0,vy:0,r:.55,n:2,safe:1,cd:0,morph:0,jump:0}
 this.nodes=[];this.shots=[];this.enemies=[];this.fx=[]
 this.shake=this.aim=this.tilt=this.time=this.score=this.wave=this.next=0
 this.resetChain()
 this.stats=new Float32Array(20);this.fields=[];this.peak=2
 this.walls=[];this.perks=[];this.choices=[]
 this.recallCD=this.dash=this.armor=this.shift=this.trail=0
 this.tilt=+(atlas.camera==='3D')
 this.notice=null;this.trophy=null
 if(run){embark(this,run,cp);return}
 for(let i=0;i<18;i++){
 let a=i*2.4,r=2+i%5*1.48
 this.node({x:Math.cos(a)*r*1.24,z:Math.sin(a)*r*.8})
 }
 wave(this)
 }
 announce(title,detail){this.notice={title,detail,end:this.time+1.45}}
 award(id){
 if(profile.earned.includes(id))return
 profile.earned.push(id);save()
 this.trophy={title:medals[id][0],end:this.time+3}
 }
 choose(i){
 const perk=this.choices[i]
 if(perk===undefined)return
 this.perks.push(perk);this.choices=[]
 this.announce(upgrades[perk][0],'Upgrade installed')
 play('up');wave(this)
 }
 recall(){
 if(this.run?.kind==="Trial"&&this.run.id%5===2)return
 if(this.recallCD>0||!this.p.n)return
 const spent=this.nodes.filter(b=>b.spent)
 const flying=this.shots.filter(b=>!b.bad&&!b.reflected&&!b.returning)
 if(!spent.length&&!flying.length)return
 this.nodes=this.nodes.filter(b=>!b.spent)
 this.shots=this.shots.filter(b=>!flying.includes(b))
 for(const b of [...spent,...flying]){
 this.shots.push({x:b.x,z:b.z,dx:0,dz:0,returning:true,hits:new Set(),damage:4,life:3})
 }
 this.announce('Vertex Recall','× '+(spent.length+flying.length))
 play('recall');this.recallCD=1.55
 if(this.run)stats(this)
 this.recallCD/=1+this.stats[8]/100
 }
 pulse(o,r,v){
 this.fx.push({x:o.x,z:o.z,radius:r,c:cyan,life:.32,max:.32})
 for(const e of this.enemies)if(distance(o,e)<r+e.r)this.damage(e,v)
 }
 node(o,s=0,a=(this.rng||Math.random)()*tau,spent=false){
 let b={spent,x:o.x,z:o.z,y:o.y||0,dy:s*.56,dx:0,dz:0,r:.14,life:18,age:0}
 impulse(b,a,s);this.nodes.push(b);return b
 }
 burst(o,c){
 for(let i=0;i<18;i++){
 let b={x:o.x,z:o.z,dx:0,dz:0,c,life:.2+Math.random()*.32,max:.52}
 impulse(b,Math.random()*tau,1+Math.random()*7);this.fx.push(b)
 }
 }
 blast(o,r,protect=false){
 const friendly=o===this.p
 this.fx.push({x:o.x,z:o.z,radius:r,c:friendly?cyan:red,life:.42,max:.42})
 this.shake=protect?4:10
 if(!protect)play('slam')
 if(friendly){
 for(let e of this.enemies)if(distance(o,e)<r+e.r+(!protect&&this.perks.includes(5)?3:0)){
 if(!protect&&this.perks.includes(5))impulse(e,angle(e,o),22*(1+this.stats[14]/100))
 else
 impulse(e,angle(o,e),13*(1+this.stats[14]/100))
 if(!protect&&distance(o,e)<r+e.r)this.damage(e,(form(o.n)===7?9:5)*(1+this.stats[3]/100))
 }
 for(const s of this.shots)if(s.bad&&distance(o,s)<=r)s.cancelled=true
 }else if(distance(o,this.p)<r)this.hit(o,2)
 }
 change(n){
 let p=this.p,old=p.n
 const cap=!this.run?Infinity:this.run.kind==='Trial'&&this.run.id%5===0?3:16+this.stats[12]
 p.n=Math.max(0,Math.min(old+n,Math.max(old,cap)));p.morph=.15
 p.r=p.n<=1?.22:p.n===2?.55:Math.min(.96,.37+p.n*.057)
 this.peak=Math.max(this.peak,p.n)
 if(p.n===1){
 this.critical=true
 if(this.run?.kind==='Story'&&this.aid<=0){
 this.aid=3;p.safe=Math.max(p.safe,1.45)
 this.announce('Last vertex','Press E to recall your shots')
 }
 }
 if(p.n>=6){this.award(0);if(this.critical)this.award(4)}
 if(p.n>=13)this.award(2)
 if(p.n&&form(old)!==form(p.n)&&this.perks.includes(3))this.pulse(p,3,3)
 if(p.n&&((old<6)!==(p.n<6)||(old<13)!==(p.n<13))){
 this.shift=.6;this.burst(p,cyan)
 this.announce(forms[form(p.n)][0],forms[form(p.n)][1])
 }
 if(old<6&&p.n>=6){play('up');p.safe=Math.max(p.safe,.8);this.blast(p,2.8,true)}
 if(old>=6&&p.n<6){play('down');p.y=p.vy=0}
 }
 hit(o,count=1){
 let p=this.p
 if(p.safe>0||p.y>.28||!p.n)return
 if(form(p.n)===7&&this.armor<=0){
 p.safe=.7;if(this.run)stats(this)
 this.armor=4/(1+this.stats[17]/100);this.pulse(p,2,2);play('hit');return
 }
 if(this.run?.kind==='Trial'&&this.run.id%5===3)count+=3
 if(this.run?.tier>=15||(this.run?.chapter>=5&&(this.run.kind!=='Story'||p.n>=9)))count++
 if(this.run?.kind==='Story'){
 if(p.n>=13)count+=2+Math.floor(this.run.chapter/3)+Math.floor((p.n-13)/4)
 if(p.n<=5)count=1
 if(p.n<=count&&this.rescue<=0){
 this.rescue=this.rescueTime;p.safe=4;this.change(7)
 this.blast(p,3,true);this.announce('Nexus rescue','Shield active · '+this.rescue+'s recharge')
 return
 }
 }
 p.safe=this.run?.kind==="Story"&&p.n<=5?1.7:1.25
 if(this.run)stats(this)
 p.safe*=1+this.stats[10]/100;this.shake=7
 const a=angle(o,p)
 impulse(p,a,10)
 for(let i=0;i<Math.min(p.n,this.run?Math.min(1,count-1):count);i++)this.node(p,9,a+.8+i)
 this.change(-count);play('hit');this.burst(p,red)
 }
 resetChain(){
 this.streak=this.charge=this.chainTime=this.drive=this.cooling=0
 this.pops=[]
 }
 reward(e,returned){
 this.streak++
 this.chainTime=2.5
 const hot=this.drive>0
 const mult=hot?5:Math.min(4,1+Math.floor(this.streak/3))
 const points=Math.round([50,150,300,250,650,5000][e.type]*(1+this.stats[13]/100))*mult
 this.score+=points
 this.pops.push({x:e.x,z:e.z,y:e.y,type:e.type,points,mult,returned,at:this.time})
 if(this.pops.length>7)this.pops.shift()
 play('kill',this.streak)
 this.chargeDrive(returned?2:1)
 }
 chargeDrive(amount){
 if(this.cooling>0||this.drive>0)return
 this.chainTime=2.5
 this.charge+=amount
 if(this.charge<5)return
 this.charge=0
 this.drive=2.6
 this.cooling=12
 this.p.cd=0
 this.fx.push({x:this.p.x,z:this.p.z,radius:6,c:[1,.57,.1],life:.34,max:.34})
 for(const b of this.shots)if(b.bad&&distance(b,this.p)<6)b.cancelled=true
 play('drive')
 }
 damage(e,v,returned=false){
 if(e.hp<=0)return
 // Story guardians and commanders damp repeated burst hits.
 if(this.run?.kind==='Story'&&(e.type===5||e.special>=8)){
 const interval=e.type===5?.15:.1
 if(this.time<(e.nextImpact||0))v*=this.p.n<9?.46:.22
 else e.nextImpact=this.time+interval
 }
 if(this.run&&e.special===undefined&&this.enemies.some(k=>k.special===0&&k.hp>0&&distance(e,k)<5))v*=.35
 e.hp-=v;e.flash=.12
 if(e.type===5&&returned&&e.hp>0)this.chargeDrive(1)
 if(e.hp<=0){
 if(e.type===5){this.walls=[];if(!this.run||e.pattern===1)this.award(3);this.announce((this.bossName||'Architect')+' down','Guardian defeated');play('slam')}
 this.reward(e,returned);this.burst(e,colors[e.type]);this.shake=4
 if(this.run&&e.type!==5){
 const drop=this.run.kind==='Story'?(this.p.n<6?.5:this.p.n<=10?.19-.01*this.run.chapter:.05-.004*this.run.chapter):this.run.kind==='Boss Rush'?0:.16-this.run.chapter*.009
 if(this.rng()>=drop)return
 }
 for(let i=0;i<(e.type===5?(this.run?.kind==="Boss Rush"?1:10):e.type===4?(this.run?3:6):e.type===3?3:1)+(v>1?1:0);i++)this.node(e,3+(this.rng||Math.random)()*4)
 }
 }
 fire(o,a,bad=false){
 let b={x:o.x,z:o.z,dx:0,dz:0,bad,damage:(o.n>=13?(this.run?.kind==="Story"?4:6):3)*(1+this.stats[11]/100),life:4}
 impulse(b,a,bad?5.35*(1+(this.run?.tier||0)*.025):31*(1+Math.min(.45,this.stats[7]/100)));this.shots.push(b)
 if(!bad){
 if(this.run?.chapter===5)for(const e of this.enemies)if(e.special===5)this.fire(e,a+Math.PI,true)
 if(this.drive>0){
 // Temporary rounds neither spend vertices nor generate recoverable ammo.
 b.hot=b.reflected=true;b.hits=new Set();b.damage=6*(1+this.stats[11]/100)
 this.fired=true;o.cd=.065/(1+this.stats[5]/100)
 play('rail');return
 }
 b.bounces=o.n===3?2:0;b.chain=form(o.n)===6;b.explode=o.n>=13
 if(this.perks.includes(4))this.shots.push({...b,dx:-b.dx,dz:-b.dz,reflected:true})
 this.fired=true;this.change(-1);o.cd=.115/(1+this.stats[5]/100)
 impulse(o,a+Math.PI,18/o.n*Math.max(.1,1-this.stats[6]/100))
 play('shoot',o.n);this.shake=3
 }
 }
 step(input){
 const p=this.p
 if(this.run){
 if(this.event)return
 fieldStep(this,dt)
 if(this.event)return
 }
 this.drive=Math.max(0,this.drive-dt)
 this.cooling=Math.max(0,this.cooling-dt)
 if((this.chainTime-=dt)<=0)this.charge=this.streak=0
 while(this.pops.length&&this.time-this.pops[0].at>.62)this.pops.shift()
 this.recallCD-=dt;this.dash-=dt;this.armor-=dt;this.shift=Math.max(0,this.shift-dt)
 if(input.recall)this.recall()
 if(input.jump&&p.n===2&&this.dash<=0){
 this.dash=.95;p.safe=Math.max(p.safe,.32);this.dashHits=new Set()
 impulse(p,input.x||input.z?Math.atan2(input.z,input.x):this.aim,35);play('jump')
 }
 this.time+=dt;this.shake*=.86;const tilt=atlas.camera==='2D'?0:atlas.camera==='3D'?1:+(p.n>=6)
 this.tilt=atlas.motion?mix(this.tilt,tilt,.19):tilt
 p.safe-=dt;p.cd-=dt;p.jump-=dt;p.morph=Math.max(0,p.morph-dt)
 // Steering stops quickly. Recoil, gravity and dash keep their own momentum.
 const len=Math.hypot(input.x,input.z)||1
 const speed=Math.max(10.6,16.3-p.n*.65)*(1+this.stats[0]/100)
 p.vx=mix(p.vx||0,input.x/len*speed,.46)
 p.vz=mix(p.vz||0,input.z/len*speed,.46)
 this.wake??=[]
 this.wake.unshift({x:p.x,z:p.z,height:p.y+2.22*p.r*this.tilt})
 if(this.wake.length>9)this.wake.pop()
 drift(p,.87)
 this.trail-=dt
 if((this.dash>.66||this.perks.includes(2))&&this.trail<=0&&Math.hypot(p.dx+p.vx,p.dz+p.vz)>1){
 this.fx.push({x:p.x,z:p.z,trail:true,life:.48,max:.48,c:cyan,hits:new Set()})
 this.trail=.055
 }
 if(input.shoot&&p.cd<=0&&(p.n>1||this.drive>0))this.fire(p,this.aim)
 if(input.jump&&p.n>=6&&!(this.run?.kind==="Trial"&&this.run.id%5===1)){
 if(p.y>0)p.vy=-28
 else if(p.jump<=0){p.vy=13;p.jump=.96/(1+this.stats[2]/100);play('jump');this.jumped=true}
 }
 if(p.y>0||p.vy>0){
 p.vy-=40*dt;p.y+=p.vy*dt
 if(p.y<=0){p.y=p.vy=0;p.safe=Math.max(p.safe,.32);this.blast(p,Math.min(5,1.8+p.n*.23)*(1+this.stats[4]/100))}
 }
 for(let e of this.enemies){
 if(e.hp<=0)continue
 if(e.special!==undefined)specialistStep(this,e,dt)
 else think(this,e,dt*(1+(this.run?.tier||0)*.018));drift(e,.88)
 if(e.state!=='spawn'&&distance(p,e)<(p.n===2?.12:p.r*.8)+e.r*.84&&e.y<.4){
 if(this.dash>.66){
 if(!this.dashHits.has(e)){this.damage(e,4);this.dashHits.add(e)}
 }else if(e.type===0&&p.n>=3)this.damage(e,1)
 else this.hit(e,e.type>=4?2:1)
 impulse(e,angle(p,e),2)
 }
 }
 const fragments=[]
 this.shots=this.shots.filter(b=>{
 if(b.cancelled)return false
 if(b.returning){
 for(const e of this.enemies)if(e.hp>0&&!b.hits.has(e)&&distance(b,e)<e.r+.31){
 this.damage(e,4*(1+this.stats[9]/100),true);b.hits.add(e);if(e.hp<=0)this.award(1)
 }
 if(distance(p,b)<.45&&p.n){
 this.change(1);play('node');this.catchTime=this.time;return false
 }
 b.dx=b.dz=0;impulse(b,angle(b,p),38)
 }
 const rate=b.bad?Math.max(.35,1-this.stats[15]/100)*(this.run?.chapter===7&&this.local%4<1.5?.3:1):1
 b.x+=b.dx*dt*rate;b.z+=b.dz*dt*rate;b.life-=dt*rate
 if(this.run&&!b.returning)fieldShot(this,b,fragments)
 let end=Math.abs(b.x)>13||Math.abs(b.z)>8||b.life<=0
 if(b.returning)return b.life>0
 if(end&&b.bounces>0&&b.life>0){
 if(Math.abs(b.x)>13)b.dx*=-1
 if(Math.abs(b.z)>8)b.dz*=-1
 b.bounces--;this.burst(b,cyan);return true
 }
 if(b.bad){
 if(b.blocked)return false
 let d=distance(p,b)
 if(p.y<.3&&d<(p.n===2?.13:p.r*.85)+.11){
 if(p.n===4||p.n>=3&&p.n<=5&&Math.abs(Math.cos(angle(b,p)-Math.atan2(b.dz,b.dx)))<.48){b.bad=false;b.damage=1;b.dx*=-1;b.dz*=-1;b.reflected=true;return true}
 this.hit(b);return false
 }
 }else{
 if(!b.blocked)for(let e of this.enemies)if(e.hp>0&&distance(b,e)<e.r+.22){
 if(b.hot){
 if(!b.hits.has(e)){b.hits.add(e);this.damage(e,b.damage)}
 continue
 }
 this.damage(e,b.damage);end=true
 if(b.chain){
 let from=e
 const seen=new Set([e])
 for(let i=0;i<3;i++){
 const next=this.enemies.filter(k=>k.hp>0&&!seen.has(k)&&distance(from,k)<5).sort((a,b)=>distance(from,a)-distance(from,b))[0]
 if(!next)break
 this.fx.push({x:from.x,z:from.z,to:{x:next.x,z:next.z},life:.25,max:.25,c:cyan})
 this.damage(next,3);seen.add(next);from=next
 }
 }
 if(b.bounces>0&&e.hp<=0){
 b.bounces--
 const target=this.enemies.find(k=>k.hp>0)
 if(target){b.dx=b.dz=0;impulse(b,angle(b,target),26);return true}
 }
 break
 }
 if(end&&b.explode){this.pulse(b,2.6,this.run?.kind==="Story"?2:4);this.burst(b,cyan)}
 if(end&&!b.reflected){
 this.node(b,4,Math.atan2(-b.dz,-b.dx),true)
 if(this.perks.includes(1))for(let i=-1;i<=1;i++){
 const shot={x:b.x,z:b.z,dx:0,dz:0,life:.42,damage:2,reflected:true}
 impulse(shot,Math.atan2(b.dz,b.dx)+i*.52,17);fragments.push(shot)
 }
 }
 }
 return !end
 })
 this.shots=this.shots.filter(b=>!b.cancelled)
 this.shots.push(...fragments)
 const drops=[]
 // Keep drops spawned by orbit damage or transformation bursts during collection.
 const pending=this.nodes;this.nodes=drops
 for(const b of pending){
 if(this.collect(b))drops.push(b)
 }
 if(this.run?.kind==='Boss Rush'&&p.n===1&&!this.nodes.length&&!this.shots.some(b=>!b.bad&&!b.reflected)){
 this.node({x:p.x>0?p.x-3:p.x+3,z:p.z}).renewable=true
 this.announce('Reserve vertex','Collect the emergency node')
 }
 if(this.nodes.length<(this.run?2:5)&&this.run?.kind!=="Boss Rush"&&Math.floor(this.time*60)%100===0)this.node({x:(this.rng||Math.random)()*22-11,z:(this.rng||Math.random)()*13-6}).renewable=true
 for(const f of this.fx)if(f.trail)for(const e of this.enemies){
 if(!f.hits.has(e)&&distance(f,e)<e.r+.28){this.damage(e,1);f.hits.add(e)}
 }
 this.fx=this.fx.filter(b=>{if(!b.radius&&!b.to&&!b.trail){b.x+=b.dx*dt;b.z+=b.dz*dt}return (b.life-=dt)>0}).slice(-1300)
 this.enemies=this.enemies.filter(e=>e.hp>0)
 if(!this.enemies.length&&(this.next-=dt)<=0&&!this.choices.length){
 if(this.run){if(p.n>0)cleared(this);return}
 if((this.wave===1||this.wave%2===0)&&this.perks.length<upgrades.length){
 const pool=upgrades.map((_,i)=>i).filter(i=>!this.perks.includes(i))
 while(pool.length&&this.choices.length<3)this.choices.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0])
 }else wave(this)
 }
 if(this.enemies.length)this.next=this.run?.kind==='Story'&&this.pack<this.packs?.21:.52
 }
 takeNode(b){
 const previous=this.p.n
 this.change(1)
 if(this.p.n===previous)return
 play('node')
 if(!b.spent&&!b.renewable&&this.run?.kind!=='Daily Anomaly')this.score+=10
 }
 collect(b){
 const p=this.p
 if(b.orbit){
 b.orbit-=dt
 const a=b.phase+this.time*7
 b.x=p.x+Math.cos(a)*1.4;b.z=p.z+Math.sin(a)*1.4
 for(const e of this.enemies)if(distance(e,b)<e.r+.24&&!b.hits.has(e)){this.damage(e,2);b.hits.add(e)}
 if(b.orbit>0&&p.n===5)return true
 if(p.n){this.takeNode(b)}
 return false
 }
 b.age+=dt;b.life-=dt/(1+this.stats[16]/100);drift(b,.96)
 b.dy-=16*dt;b.y+=b.dy*dt
 if(b.y<0){b.y=0;b.dy*=-.34}
 if(b.age>.18&&distance(b,p)<(1.42+p.r)*(this.perks.includes(0)?1.65:1)*(1+this.stats[1]/100)&&p.n){
 if(distance(b,p)<.44+p.r*.68){
 if(p.n===5){b.orbit=.32;b.phase=(this.rng||Math.random)()*tau;b.hits=new Set();return true}
 this.takeNode(b);return false
 }
 impulse(b,angle(b,p),4.4)
 }
 return b.life>0
 }
}
