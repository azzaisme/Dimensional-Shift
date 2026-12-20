// Mouse aim is updated faster than keyboard movement. No target leading.
export default function pilot(s) {
  const {memory:m,p,random:r,tick} = s
  if (!m.keys) {
    m.keys = {x:0,z:0,aim:0,shoot:false}
    m.look=10
    m.step=16
    m.space=0
    m.recall=0
    m.side=r()<0.5 ? 1 : -1
  }
  const keys=m.keys
  keys.jump=keys.recall=false
  if (tick<m.look && tick<m.step) return keys

  const dist=a=>Math.hypot(a.x-p.x,a.z-p.z)
  const nearest=list=>list.reduce((a,b)=>!a || dist(b)<dist(a) ? b : a,null)
  const foe=nearest(s.enemies)
  const ring=nearest(s.fields.filter(a=>a.kind==='beacon'))
  const node=nearest(s.nodes.filter(a=>!a.spent))
  const close=foe && dist(foe)<foe.r+1.8
  if(tick>=m.look){
    m.look=tick+8+Math.floor(r()*7)
    keys.shoot=!!foe && (p.n>2 || !node || close || dist(foe)<6)
    if(foe) keys.aim=Math.atan2(foe.z-p.z,foe.x-p.x)+(r()+r()-1)*.21
    if(tick>=m.recall && (p.n<=1 || (p.n<=3 && r()<.2) || (s.shots.some(a=>!a.bad) && r()<.11))){
      keys.recall=true
      m.recall=tick+40+Math.floor(r()*38)
    }
  }
  if(tick>=m.step){
    m.step=tick+14+Math.floor(r()*12)
    if(r()<.12) m.side*=-1
    const danger=close || (r()<.55 && s.shots.some(a=>a.bad && dist(a)<2))
    if(danger && tick>=m.space && r()<.62){
      keys.jump=true
      m.space=tick+52+Math.floor(r()*55)
    }
    const target=ring || (node && (p.n<=3 || !foe || dist(node)<2.5) ? node : null)
    let x=0,z=0
    if(target && (!close || r()<.62 || keys.jump)){
      if(dist(target)>.65){
        x=target.x-p.x
        z=target.z-p.z
      }
    } else if(foe){
      const dx=foe.x-p.x,dz=foe.z-p.z
      const towards=close ? -1.6 : dist(foe)>7 ? 1.4 : -.3
      x=dx*towards-dz*m.side
      z=dz*towards+dx*m.side
      if(Math.abs(p.x)>11 && p.x*x>0) x*=-1
      if(Math.abs(p.z)>6 && p.z*z>0) z*=-1
    }
    const cutoff=Math.hypot(x,z)*.38
    keys.x=Math.abs(x)>cutoff ? Math.sign(x) : 0
    keys.z=Math.abs(z)>cutoff ? Math.sign(z) : 0
  }
  return keys
}

export function choose({event,options,random}){
  const preferences=event==='route' ? /safe|calm|quiet|shelter/i :
    event==='shop' ? /repair|heal/i : /damage|power|shield|split|pierc|double|rapid|multi|regen/i
  const preferred=options.findIndex(name=>preferences.test(name))
  return preferred>=0 ? preferred : Math.floor(random()*options.length)
}
