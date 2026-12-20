// New keyboard and mouse player. Re-evaluate every 300–520 ms.
export default function pilot({p, enemies, nodes, fields, random, memory:m}) {
  if (m.wait > 0) {
    m.wait--
    return {...m.held, jump:false, recall:false}
  }
  m.wait = 17 + Math.floor(random()*14)
  const distance = t => t ? Math.hypot(t.x-p.x, t.z-p.z) : Infinity
  const nearest = list => list.reduce((a,b)=>distance(a)<distance(b)?a:b, null)
  const foe = nearest(enemies)
  const ring = nearest(fields.filter(t=>t.kind==='beacon'))
  const supply = nearest(nodes)
  const panic = distance(foe)<2.6
  const low = p.n<=1
  const empty = p.n===0
  // First look for a pickup when stranded. Eventually remember E sooner.
  m.dry = empty ? (m.dry||0)+1 : 0
  const practice = Math.min(1,(m.recalls||0)/9)
  const recall = (empty && (m.dry >= 5 || random()<0.08+practice*0.66)) ||
    (low && !empty && random()<0.04+practice*0.23)
  if (recall) m.recalls = (m.recalls||0)+1
  let goal = ring
  let retreat = false
  if (!goal) {
    if (panic && random()<0.8) {
      goal = foe
      retreat = true
    } else if (supply && (low || distance(supply)<3.4)) goal = supply
    else if (distance(foe)>5 && foe) goal = foe
    else if (random()<0.5) goal = {x:random()*16-8,z:random()*10-5}
  }
  let x=0,z=0
  if (goal && distance(goal)>(ring?0.55:0.25)) {
    const dir = Math.atan2(goal.z-p.z,goal.x-p.x) + (random()-0.5)*0.45
    x = Math.round(Math.cos(dir))*(retreat?-1:1)
    z = Math.round(Math.sin(dir))*(retreat?-1:1)
  }
  const aim = foe ? Math.atan2(foe.z-p.z,foe.x-p.x)+(random()-0.5)*(panic?0.95:0.38) : 0
  const shoot = !!foe && (panic || random()<(low?0.47:0.86))
  const jump = panic && random()<0.22
  m.held = {x,z,aim,shoot,jump,recall}
  return m.held
}

export function choose({options}) {
  const safe = options.findIndex(name=>/repair|shield|safe|heal/i.test(name))
  return safe<0 ? 0 : safe
}
