import {angle,distance,tau,clamp} from './math.js'
export function wave(g){
 g.wave++
 if(g.wave>=10)g.award(5)
 if(g.wave%5===0){
 const hp=65+g.wave*5
 g.enemies.push({type:5,x:0,z:-3,y:0,r:1.4,dx:0,dz:0,flash:0,hp,max:hp,state:'spawn',age:0,cycle:0,timer:1.6,volley:1.5})
 g.announce('THE ARCHITECT','Dodge the walls or jump over them')
 return
 }
 const types=[0,0,0,1,1]
 if(g.wave>=2)types.push(2,3)
 if(g.wave>=3||g.peak>=6)types.push(4)
 for(let i=1;i<Math.min(g.wave,14);i++)types.push(1+Math.floor(Math.random()*Math.min(g.wave,4)))
 types.forEach((type,i)=>{
 const a=i*tau/types.length+g.wave
 let x=11*Math.cos(a),z=6*Math.sin(a)
 if(distance({x,z},g.p)<5){x=-x;z=-z}
 g.enemies.push({type,x,z,y:0,dx:0,dz:0,r:[.24,.48,.6,.5,.85][type],hp:[1,1,3,2,6][type],state:'spawn',timer:.14+i*.045,a,flash:0})
 })
}
export function think(g,e,dt){
 if(e.type===5)return g.run?guardian(g,e,dt):architect(g,e,dt)
 const p=g.p, t=e.type
 function state(s,d){e.state=s;e.timer=d}
 function move(a,s){e.x+=Math.cos(a)*s*dt;e.z+=Math.sin(a)*s*dt}
 e.timer-=dt;e.flash-=dt
 if(e.state==='spawn'||e.state==='recover'){
 if(e.timer<=0)state('move',.4+(g.rng||Math.random)()*.62)
 }else if(t===0){
 move(angle(e,p)+Math.sin(g.time*2+e.a)*1.3,3.2)
 }else if(t===3){
 let best=p,d=Infinity
 for(let o of g.nodes)if(!o.orbit&&distance(e,o)<d){best=o;d=distance(e,o)}
 move(angle(e,best),5.2)
 if(d<e.r+.12){g.nodes.splice(g.nodes.indexOf(best),1);e.r=Math.min(1.12,e.r+.08);e.flash=.14;e.hp=Math.min(e.feedCap??=e.hp+4,e.hp+1)}
 }else if(e.state==='move'){
 e.a=angle(e,p)
 if(t!==2)move(e.a,t===1?4.25:4.1)
 if(e.timer<=0)state('warn',t===4?.95:.64)
 }else if(e.state==='warn'){
 if(e.timer<=0){
 if(t===2){
 for(let i=0;i<10;i++)g.fire(e,e.a+i*tau/10,true)
 state('recover',1)
 }else state('attack',t===4?.65:.36)
 }
 }else{
 if(t===1)move(e.a,21)
 else{
 e.y=Math.max(0,2.4*Math.sin(Math.PI*e.timer/.65))
 if(e.timer<=0)g.blast(e,3.6)
 }
 if(e.timer<=0)state('recover',.84)
 }
 e.x=clamp(e.x,-13+e.r,13-e.r);e.z=clamp(e.z,-8+e.r,8-e.r)
}

// The Architect changes the orientation and gaps in its laser walls each cycle.
function architect(g,e,dt){
 e.age+=dt
 const enraged=e.hp<=e.max/2
 e.flash-=dt;e.timer-=dt;e.volley-=dt
 e.x=Math.sin(e.age*.6)*5;e.z=-3+Math.sin(e.age)*1.4
 if(e.volley<=0){
 const count=enraged?16:11
 for(let i=0;i<count;i++)g.fire(e,angle(e,g.p)+i*tau/count,true)
 e.volley=enraged?1.45:2.2
 }
 if(e.timer<=0){
 if(e.state==='warn'){
 e.state='attack';e.timer=1.8
 }else if(e.state==='attack'){
 e.state='recover';e.timer=enraged?.5:1.2;g.walls=[]
 }else{
 e.state='warn';e.timer=enraged?1:1.45
 const vertical=e.cycle++%2===0
 for(const offset of [-1,0,1]){
 const at=(vertical?7:4)*offset
 const gap=(offset===0?1:-1)*(vertical?3:6)*(e.cycle%4<2?1:-1)
 const limit=vertical?8:13
 for(const [lo,hi] of [[-limit,gap-1.8],[gap+1.8,limit]]){
 g.walls.push({vertical,at,lo,hi})
 }
 }
 }
 }
 if(e.state==='attack'&&g.p.y<.28){
 for(const wall of g.walls){
 const {vertical,at,lo,hi}=wall
 const along=vertical?g.p.z:g.p.x,across=vertical?g.p.x:g.p.z
 if(along>=lo&&along<=hi&&Math.abs(across-at)<g.p.r*.6+.12)g.hit(e,2)
 }
 }
}

function guardian(g,e,dt){
 if(e.pattern===1)return architect(g,e,dt)
 if(e.state==='spawn'&&e.age>=.8)e.state='move'
 const id=e.pattern,pattern=id%8,phase=e.hp<e.max*.5
 const speed=1+(phase?.38:0)+(id>=16?.28:0)+g.run.tier*.018
 e.age+=dt*speed;e.timer-=dt*speed;e.flash-=dt;e.volley-=dt*speed
 const a=e.age*(.38+.04*pattern)
 e.x=Math.cos(a)*[7,5,9,6,4,8,7,9][pattern]
 e.z=Math.sin(a*(id%3+1))*4.5
 if(e.volley<=0){
 const aim=angle(e,g.p),count=[12,8,5,10,16,4,6,14][pattern]+(phase?3:0)
 const spread=pattern%2?.22:tau/count
 for(let k=0;k<count;k++){
 const theta=aim+(k-count/2)*spread+(pattern===4?a:0)
 g.fire(e,theta,true)
 if(id>=8&&k%3===0)g.fire(e,theta+Math.PI+.17,true)
 }
 e.volley=[2,1.3,.95,1.65,2.15,.84,1.25,1.9][pattern]
 }
 if(e.timer<=0){
 const p=g.p
 if(pattern===0||pattern===5||pattern===7){
 for(let i=-1;i<=1;i++)g.fields.push({kind:'echo',x:p.x+i*3,z:p.z+i*(pattern-4),cd:1.3})
 }else if(pattern===2||pattern===6){
 for(let i=-1;i<=1;i++)g.fields.push({kind:'echo',x:p.x,z:p.z+i*3,cd:1.05})
 }else{
 if(e.state==='warn'){g.blast(e,3.6);e.state='attack'}
 else{e.state='warn';e.timer=.9;return}
 }
 e.timer=2.9
 }
}
