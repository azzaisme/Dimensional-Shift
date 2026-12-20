// Aim at nearby threats, strafe, and collect between bursts.
export default function pilot(s) {
  const {p,memory:m,tick,random}=s;
  if (tick<m.next) return m.hold;
  m.next=tick+7+Math.floor(5*random());
  if (!m.side || random()<.045) m.side=random()<.5?-1:1;
  const d=o=>Math.hypot(o.x-p.x,o.z-p.z);
  const nearest=list=>[...list].sort((a,b)=>d(a)-d(b))[0];
  const threat=nearest(s.enemies), ring=nearest(s.fields.filter(o=>o.kind==='beacon'));
  const fresh=nearest(s.nodes.filter(o=>!o.spent)), node=fresh||nearest(s.nodes);
  let x=0,z=0;
  function pull(o,w) {
    const scale=w/Math.max(.22,d(o));
    x+=(o.x-p.x)*scale;
    z+=(o.z-p.z)*scale;
  }
  if (ring && (p.n || !node)) {
    pull(ring,2.2);
  } else if (node && (p.n<3 || d(node)<4 || !threat)) {
    pull(node,1.65);
  } else if (threat) {
    const a=Math.atan2(threat.z-p.z,threat.x-p.x);
    x=-Math.sin(a)*m.side; z=Math.cos(a)*m.side;
    if(d(threat)>5) pull(threat,1.2);
    if(d(threat)<3) pull(threat,-.8);
  } else pull({x:0,z:0},1);
  let danger=false;
  for (const o of s.enemies) {
    const gap=d(o)-o.r;
    if(gap<2) pull(o,-(2-gap)*1.3);
    if(gap<1.6) danger=true;
  }
  for(const o of s.shots) if(o.bad && d(o)<2.1 && random()<.8) {
    pull(o,-2);
    danger=true;
  }
  if(Math.abs(p.x)>11.7 && x*p.x>0) {x=-.55*Math.sign(p.x);m.side*=-1;}
  if(Math.abs(p.z)>6.8 && z*p.z>0) {z=-.55*Math.sign(p.z);m.side*=-1;}
  if(ring && d(ring)<.68 && !danger) x=z=0;
  else {x+=.25*(random()-.5);z+=.25*(random()-.5);}
  const aim=threat?Math.atan2(threat.z-p.z,threat.x-p.x)+.13*(random()-.5):0;
  const shoot=!!threat && d(threat)<12 && (p.n>1 || (!node || d(node)>4) && d(threat)<5);
  const recall=(!m.recall || tick>=m.recall) && (p.n<=1 || s.shots.filter(o=>!o.bad).length>=3 || s.nodes.some(o=>o.spent && d(o)>4));
  if(recall)m.recall=tick+38;
  const jump=(!m.jump || tick>=m.jump) && (p.y>.6 ? threat && d(threat)<2.8 : danger || (node && p.n===2 && d(node)>6));
  if(jump)m.jump=tick+16;
  m.hold={x,z,aim,shoot};
  return {...m.hold,jump:!!jump,recall};
}
export function choose({event,options}) {
  const priorities=event==='route'?[/safe|quiet|calm|shelter/i]:[/repair|heal/i,/shield|armor/i,/damage|power|pierc/i,/recall|return/i,/speed/i];
  for(const re of priorities) {
    const i=options.findIndex(name=>re.test(name));
    if(i>=0)return i;
  }
  return 0;
}
