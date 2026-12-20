// Blind speed pilot. Reconsider aim and footwork roughly every 110 ms.
export default function pilot(s) {
  const {memory:m,p,tick:t}=s
  if(t<m.next)return m.hold
  m.next=t+6+Math.floor(3*s.random())
  const d=(a,b=p)=>Math.hypot(a.x-b.x,a.z-b.z)
  const nearest=list=>list.reduce((a,b)=>!a||d(a)>d(b)?b:a,null)
  const foe=nearest(s.enemies), supply=nearest(s.nodes.filter(n=>!n.spent))
  const ring=nearest(s.fields.filter(f=>f.kind==='beacon'))
  const shots=s.shots.filter(b=>b.bad&&d(b)<5)
  const need=p.n<=2
  const goal=(p.n<=1&&supply)||ring||(supply&&(need||d(supply)<1.8)&&supply)||foe||supply||{x:0,z:0}
  let best=-Infinity,move
  const side=Math.sin(t*.026)>0?1:-1
  for(let i=0;i<=8;i++) {
    const x=i===8?0:Math.cos(Math.PI*i/4), z=i===8?0:Math.sin(Math.PI*i/4)
    const q={x:p.x+1.35*x,z:p.z+1.35*z}
    let v=-Math.abs(d(goal,q)-(goal===foe?3.3+foe.r:0))*(goal===ring?3:1.5)
    if(foe&&goal===foe)v+=side*.62*((foe.x-p.x)*z-(foe.z-p.z)*x)/Math.max(1,d(foe))
    for(const e of s.enemies)v-=Math.max(0,2.25+e.r-d(e,q))**2*2.8
    for(const b of shots){
      const l=Math.hypot(b.dx,b.dz)||1
      for(const step of [0.7,1.9,3])v-=Math.max(0,1.1-d({x:b.x+step*b.dx/l,z:b.z+step*b.dz/l},q))**2*4
    }
    v-=3*Math.max(0,Math.abs(q.x)-12.5,Math.abs(q.z)-7.5)
    v+=s.random()*.13
    if(v>best){move={x,z};best=v}
  }
  const danger=(foe&&d(foe)<foe.r+1.75)||shots.some(b=>d(b)<1.4)
  const aim=foe?Math.atan2(foe.z-p.z,foe.x-p.x)+(s.random()-.5)*.055:m.hold?.aim||0
  const recall=(need||s.nodes.some(n=>n.spent&&d(n)>3))&&t>=(m.r||0)
  if(recall)m.r=t+31
  const jump=!!(danger||p.n===2&&d(goal)>4)&&t>=(m.j||0)
  if(jump)m.j=t+(p.y>0?40:18)
  m.hold={...move,aim,shoot:!!foe&&(p.n>2||d(foe)<5||!supply),jump:false,recall:false}
  return {...m.hold,recall,jump}
}
let logs=0
export function choose({event,options}) {
  const score=name=>{
    const priorities=[/damage|pierc|power|double|triple|multishot|split|volley|critical|burst|barrage/i,/fire rate|rapid|chain|blast|explos|ricochet|nova|shatter|spread/i,/recall|reclaim|reload|attack|shot|shard|projectile/i,/speed|magnet|supply|regen|vertex|vertices/i,/upgrade|augment|mod|card|safe|quiet|calm/i,/shield|armor|repair/i]
    const i=priorities.findIndex(re=>re.test(name))
    return /elite|unmarked|secret|hunt/i.test(name)?-1:i<0?0:priorities.length-i
  }
  const scores=options.map(score)
  const pick=scores.indexOf(Math.max(...scores))
  if(logs++<15)console.error(event,options,pick)
  return pick
}
