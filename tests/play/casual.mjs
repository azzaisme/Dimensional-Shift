// Check aim and movement roughly four times per second, using eight directions.
export default function pilot(s) {
  const {memory:m, p, tick, random} = s
  if (tick < m.next) return {...m.held}
  m.next = tick + 11 + Math.floor(random()*8)
  const dist = o => Math.hypot(o.x-p.x,o.z-p.z)
  const closest = a => a.slice().sort((a,b) => dist(a)-dist(b))[0]
  const target = closest(s.enemies)
  const range = target ? dist(target) : Infinity
  const beacon = closest(s.fields.filter(f=>f.kind==='beacon'))
  const ammo = closest(s.nodes.filter(n=>!n.spent))
  const danger = s.shots.some(sh=>sh.bad && dist(sh)<2.5) || range<2
  if (!m.turn || random()<0.1) m.turn = random()<0.5 ? 1 : -1
  let x=0,z=0
  function walk(o) {
    const a = Math.round(Math.atan2(o.z-p.z,o.x-p.x)*4/Math.PI)*Math.PI/4
    x=Math.round(Math.cos(a))
    z=Math.round(Math.sin(a))
  }
  if (beacon) {
    if (dist(beacon)>0.85) walk(beacon)
  } else if (ammo && (p.n<3 || dist(ammo)<3) && range>2.25) {
    walk(ammo)
  } else if (target) {
    const a = Math.atan2(target.z-p.z,target.x-p.x)
    const dir = a + m.turn*(range<3 ? 2.45 : range<6 ? 1.55 : 0.55)
    walk({x:p.x+Math.cos(dir),z:p.z+Math.sin(dir)})
    if (Math.abs(p.x+x)>12 || Math.abs(p.z+z)>7) {
      m.turn*=-1
      walk({x:random()*10-5,z:random()*8-4})
    }
  } else if (ammo && p.n<5) walk(ammo)
  const aim = target ? Math.atan2(target.z-p.z,target.x-p.x)+(random()-.5)*.22 : 0
  const recall = p.n<=2 && tick>=(m.recall||0) && random()<.7
  if (recall) m.recall=tick+95
  const jump = danger && !p.y && tick>=(m.jump||0) && random()<.62
  if (jump) m.jump=tick+85
  const shoot = !recall && range<10 && (p.n>2 || (p.n===2 && (range<3 || !ammo || random()<.24)))
  m.held={x,z,aim,shoot:false,jump:false,recall:false}
  return {...m.held,shoot,jump,recall}
}

export function choose({options}) {
  return Math.max(0,options.findIndex(name=>/repair|shield|safe|heal|armor|extra vertex/i.test(name)))
}
