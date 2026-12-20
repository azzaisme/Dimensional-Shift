import {validateProfile} from './validation.js'
export const upgrades=[
 ['Magnetic Core','Pull loose vertices from 65% farther away.'],
 ['Split Vertex','Shots release three smaller shards on impact.'],
 ['Afterimage','Leave a damaging trail as you move.'],
 ['Unstable Geometry','Each change of shape blasts nearby enemies.'],
 ['Perfect Symmetry','Fire a free mirrored shot in the opposite direction.'],
 ['Gravity Well','Slams pull distant enemies into the impact zone.']
]
export const forms=[
 ['Dot','Critical · collect a node'],['Line','Space · dash'],['Triangle','Ricochet'],
 ['Square','Reflect'],['Pentagon','Orbital guard'],['Pyramid','Ground slam'],
 ['Octahedron','Chain lightning'],['Cube','Armor · crush'],['Icosahedron','Explosive shots']
]
export function form(n){return n<7?Math.max(0,n-1):n<9?6:n<13?7:8}
export const medals=[
 ['First shift','Enter 3D.'],['Boomerang','Destroy an enemy on recall.'],
 ['High voltage','Reach 13 vertices.'],['Demolition','Defeat the Architect.'],
 ['Last stand','Return from a dot to 3D.'],['Double digits','Reach wave 10.']
]
export const styles=[
 ['Glacier','#49d6ff',-1],['Orchid','#cf83ff',1],['Solar','#ffb448',2],['Jade','#52ffac',3]
]
export let profile={runs:[],earned:[],style:0}
const profileKey='shape-up:records:1'
let snapshot=null,blocked=false
export let storageStatus='Local save'
function warnSave(message){
 storageStatus=message
 const warning=document.getElementById('saveWarning')
 if(warning){warning.hidden=!message;warning.textContent=message}
 return false
}
try{
 snapshot=localStorage.getItem(profileKey)
 if(snapshot!==null)Object.assign(profile,validateProfile(JSON.parse(snapshot)))
}catch{
 blocked=true
 warnSave(snapshot===null?'Session only · Storage unavailable':'Unreadable save preserved · Restore a backup in Settings')
}
window.addEventListener('storage',event=>{
 if((event.key===profileKey||event.key===null)&&event.newValue!==snapshot){
 blocked=true
 warnSave('Newer save detected · Reload to use it or export this session')
 }
})
export function save(replacement=null){
 if(blocked&&!replacement)return false
 try{
 if(!replacement&&localStorage.getItem(profileKey)!==snapshot){
 blocked=true
 return warnSave('Newer save detected · Reload to use it or export this session')
 }
 const next=JSON.stringify(replacement||profile)
 if(next!==snapshot||replacement)localStorage.setItem(profileKey,next)
 snapshot=next;blocked=false;warnSave('');storageStatus='Local save'
 return true
 }catch{return warnSave('Session only · Export a backup in Settings')}
}
export function record(g){
 profile.runs.push({score:g.score,wave:g.wave,peak:g.peak})
 profile.runs.sort((a,b)=>b.score-a.score||b.wave-a.wave)
 profile.runs.length=Math.min(profile.runs.length,10)
 save()
}
