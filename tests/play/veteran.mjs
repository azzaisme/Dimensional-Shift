// Aggressive close-range circle strafing. Make decisions about 8 times a second.
export default function pilot(s) {
  const {memory:m,p,tick,random}=s;
  if(tick < m.next) return m.hold;
  const dt = tick-(m.last ?? tick);
  m.last=tick;
  m.next=tick+6+Math.floor(random()*4);
  if (!(tick<m.turn)) {
    m.spin=random()<.5?1:-1;
    m.turn=tick+65+random()*110;
  }
  const dist = a => Math.hypot(a.x-p.x,a.z-p.z);
  const near = arr => arr.reduce((a,b)=>!a||dist(b)<dist(a)?b:a,null);
  const foe=near(s.enemies), ring=near(s.fields.filter(f=>f.kind==='beacon'));
  const node=near(s.nodes.filter(n=>!n.spent));
  const d=foe?dist(foe):Infinity;
  const tight=foe&&d<foe.r+1.5;
  const bullet=near(s.shots.filter(a=>a.bad&&(a.x-p.x)*a.dx+(a.z-p.z)*a.dz<0));
  const danger=bullet&&dist(bullet)<2.6;
  const recall=!(tick<m.recall)&&(p.n<=1||s.nodes.some(n=>n.spent&&dist(n)>4)||s.shots.some(a=>!a.bad&&dist(a)>6));
  if(recall) m.recall=tick+24;
  let x=0,z=0;
  function steer(a,w,side=0) {
    const r=Math.max(.15,dist(a)),u=(a.x-p.x)/r,v=(a.z-p.z)/r;
    x+=u*w-v*side;
    z+=v*w+u*side;
  }
  const loot=node&&(p.n<=1||(!ring&&(p.n<4||!foe||dist(node)<2)));
  if(loot) steer(node,2);
  else if(ring) {
    if(dist(ring)>.42) steer(ring,2);
  } else if(foe) {
    steer(foe,Math.min(1.6,Math.max(-1.2,(d-foe.r-2.2)*.6)),m.spin*(d<6?1:.35));
  } else steer({x:0,z:0},dist({x:0,z:0})>2?1:0);
  if(tight) steer(foe,-1.6);
  if(danger) {
    const side=(bullet.x-p.x)*z-(bullet.z-p.z)*x;
    steer(bullet,-.45,side<0?-2:2);
  }
  if(!ring&&!loot) {
    if(Math.abs(p.x)>11.5) x-=Math.sign(p.x)*1.5;
    if(Math.abs(p.z)>6.6) z-=Math.sign(p.z)*1.5;
  }
  let jump=false;
  if(!(tick<m.jump)&&((p.y>.35&&tight)||(p.y<.1&&(tight||danger||d<4&&p.n>=3)))) {
    jump=true;
    m.jump=tick+(p.y>.35?24:17);
  }
  let aim=m.hold?.aim||0;
  if(foe) {
    let dx=foe.x-p.x,dz=foe.z-p.z;
    if(m.prev&&m.prev.type===foe.type&&Math.hypot(foe.x-m.prev.x,foe.z-m.prev.z)<1.2) {
      const lead=Math.min(1.3,2*d/dt);
      dx+=(foe.x-m.prev.x)*lead;
      dz+=(foe.z-m.prev.z)*lead;
    }
    aim=Math.atan2(dz,dx)+(random()-.5)*.065;
  }
  m.prev=foe?{...foe}:null;
  m.hold={x,z,aim,shoot:!!foe&&p.n>0&&(p.n>1||d<4||!node)};
  return {...m.hold,jump,recall};
}

export function choose({event,options}) {
  const prefs=event==='route'?[/elite|hunt|signal|risk/i]:[
    /recall|return/i,/vertex|vertices|regen|reload/i,/pierce|chain|split|multishot/i,
    /damage|power|blast|burst|double/i,/shield|armor|repair/i,/jump|slam/i
  ];
  for(const re of prefs){
    const pick=options.findIndex(o=>re.test(o));
    if(pick>=0) return pick;
  }
  return 0;
}
