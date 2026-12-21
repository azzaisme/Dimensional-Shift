import {objective} from './expedition.js'
import {storageStatus,upgrades,forms,form,profile,medals,styles,save} from './progress.js'
const panel=document.querySelector('#panel')
const glyphs=[
 'M5 5V14A7 7 0 0 0 19 14V5H15V14A3 3 0 0 1 9 14V5ZM5 9H9M15 9H19',
 'M12 22V12L3 5M12 12L21 5M12 12V2M8 5L12 2L16 5M3 10V5H7M17 5H21V10',
 'M10 3L22 12L10 21ZM7 6L3 12L7 18M6 12H10',
 'M12 1L14 9L22 6L17 12L22 18L14 15L12 23L10 15L2 18L7 12L2 6L10 9Z',
 'M10 4L1 12L10 20ZM14 4L23 12L14 20Z',
 'M3 12C3 0 22 1 22 12C22 23 7 24 7 13C7 6 18 6 17 13C17 17 12 17 12 13'
]
export function offer(g,select){
 panel.hidden=false
 panel.innerHTML='<div class="eyebrow">Wave '+g.wave+' complete</div><h1>CHOOSE AN UPGRADE</h1><div class="row">'+g.choices.map((id,i)=>{
 const [name,desc]=upgrades[id]
 return '<button class="choice"><kbd>'+(i+1)+'</kbd><svg viewBox="0 0 24 24" style="stroke-width:1.1"><path d="'+glyphs[id]+'"/></svg><strong>'+name+'</strong><span>'+desc+'</span></button>'
 }).join('')+'</div>'
 panel.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>select(i))
}
export function records(close){
 panel.hidden=false
 panel.innerHTML='<div class="eyebrow">'+(storageStatus==='Local save'?'Local leaderboard':'Session only')+'</div><h1>RECORDS & STYLES</h1><div class="row"><div class="box"><h3>TOP RUNS</h3>'+
 (profile.runs.map((r,i)=>'<section><b>#'+(i+1)+'</b> W'+r.wave+' · '+r.peak+' VTX <b>'+r.score.toLocaleString()+'</b></section>').join('')||'<span>Finish a run to set your first score.</span>')+
 '</div><div class="box"><h3>ACHIEVEMENTS &nbsp; '+profile.earned.length+' / '+medals.length+'</h3>'+
 medals.map(([name,desc],i)=>'<span><b class="'+(profile.earned.includes(i)?'earned':'')+'">'+(profile.earned.includes(i)?'◆ ':'◇ ')+name+'</b> · '+desc+'</span>').join('')+
 '</div></div><div class="row">'+styles.map(([name,color,id],i)=>{
 const locked=id>=0&&!profile.earned.includes(id)
 return '<button class="skin '+(i===profile.style?'active':'')+'" '+(locked?'disabled':'')+' style="color:'+color+'">◆ &nbsp;'+name+'<span>'+(locked?medals[id][0]:i===profile.style?'Equipped':'Equip')+'</span></button>'
 }).join('')+'</div><button id="back">← &nbsp; BACK</button>'
 panel.querySelectorAll('.skin').forEach((b,i)=>b.onclick=()=>{profile.style=i;save();records(close)})
 panel.querySelector('#back').onclick=close
 panel.querySelector('.skin.active')?.focus()
}
function put(id,html){
 const el=document.getElementById(id)
 if(el.dataset.value!==html){el.innerHTML=html;el.dataset.value=html}
}
export function updateHUD(g){
 const meter=document.getElementById('combo')
 const hot=g.drive>0,cooling=!hot&&g.cooling>0
 const title=hot?'OVERDRIVE ×5':g.streak?g.streak+' KILL CHAIN':'OVERDRIVE'
 const hint=hot?'HOLD FIRE · '+g.drive.toFixed(1)+'s':cooling?'RECHARGE '+Math.ceil(g.cooling)+'s':g.charge+'/5 · '+(g.enemies.some(e=>e.type===5)?'RECALL HITS +1':'RECALL KILLS +2')
 const fill=hot?g.drive/2.6:cooling?1-g.cooling/9.4:g.charge/5
 if(meter.firstChild.textContent!==title)meter.firstChild.textContent=title
 if(meter.lastChild.textContent!==hint)meter.lastChild.textContent=hint
 meter.classList.toggle('hot',hot)
 meter.classList.toggle('cooling',cooling)
 meter.querySelector('i').style.transform='scaleX('+fill+')'
 meter.style.setProperty('--time',Math.max(0,g.chainTime/2.5))
 const guide=document.getElementById('guide')
 guide.hidden=g.time>14||g.enemies.some(e=>e.type===5)
 if(!guide.hidden)document.getElementById('ringGuide').hidden=!g.fields.some(f=>f.kind==='beacon')
 const n=g.p.n,[name,ability]=forms[form(n)]
 const seconds=s=>s>0?' '+s.toFixed(1)+'s':''
 const count=g.nodes.filter(b=>b.spent).length+g.shots.filter(b=>!b.bad&&!b.reflected&&!b.returning).length
 const trial=g.run?.kind==='Trial'?g.run.id%5:-1
 let action=ability
 if(n===2)action+=seconds(g.dash)
 if(n>=6&&trial===1)action+=' / GROUNDED'
 else if(n>=6)action+='  /  SPACE '+(g.p.y>0?'SLAM':'JUMP'+seconds(g.p.jump))
 if(form(n)===7&&g.armor>0)action='Armor'+seconds(g.armor)+' · '+action
 put('status',(trial===2?'RECALL DISABLED':'[E] RECALL '+(g.recallCD>0?seconds(g.recallCD):'×'+count))+' &nbsp; | &nbsp; '+name+' · '+action)
 const reserve=g.run?.kind==='Story'?'<span class="rescue">◇ RESCUE '+(g.rescue>0?Math.ceil(g.rescue)+'s':'READY')+'</span><br>':''
 put('build',reserve+(g.run?'◈ '+g.run.loot+' CORES · '+g.run.mods.length+' MODS<br>':'')+g.perks.map(i=>'◇ '+upgrades[i][0]).join('<br>'))
 const boss=g.enemies.find(e=>e.type===5)
 const countdown=trial===4?' · '+Math.max(0,Math.ceil(300-g.run.elapsed))+'s LEFT':''
 put('boss',boss?(g.bossName||'THE ARCHITECT')+countdown+' &nbsp; '+(boss.state==='warn'?(g.walls.length?'⚠ WALLS ARMING':'⚠ SHOCKWAVE'):boss.hp<boss.max/2?'PHASE II':'PHASE I')+'<div><i style="width:'+boss.hp/boss.max*100+'%"></i></div>':g.run?objective(g)+countdown:'')
 put('notice',!hot&&g.notice?.end>g.time?g.notice.title+'<small>'+g.notice.detail+'</small>':'')
 put('trophy',g.trophy?.end>g.time?'◆ Achievement · '+g.trophy.title:'')
}
