let previous=[],pointer=-1
document.addEventListener('pointerdown',()=>document.body.classList.remove('usingPad'))
export function assistedAim(initial,p,enemies){
 let best=.25,result=initial
 for(const enemy of enemies){
 const a=Math.atan2(enemy.z-p.z,enemy.x-p.x)
 const diff=Math.abs(Math.atan2(Math.sin(a-initial),Math.cos(a-initial)))
 if(diff<best){best=diff;result=a}
 }
 return result
}
export function controller(mode,actions){
 const pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected)
 if(!pad)return null
 const down=pad.buttons.map(b=>b.pressed)
 const edge=i=>down[i]&&!previous[i]
 const active=mode==='play'
 if(active){
 if(edge(9))actions.pause()
 else if(edge(3))actions.view()
 }else{
 if(edge(1)||edge(9))actions.back()
 const buttons=[...document.querySelectorAll('button:not(:disabled)')].filter(b=>{
 if(!b.offsetWidth)return false
 return !document.querySelector('#nexus').hidden?b.closest('#nexus'):!document.querySelector('#panel').hidden?b.closest('#panel'):true
 })
 if(buttons.length){
 if(edge(12)||edge(14)||edge(13)||edge(15)){
 const n=buttons.indexOf(document.activeElement)
 pointer=(n<0?0:(n+(edge(12)||edge(14)?-1:1)+buttons.length)%buttons.length)
 document.body.classList.add('usingPad');buttons[pointer].focus()
 }
 if(edge(0))(buttons.includes(document.activeElement)?document.activeElement:buttons.find(b=>b.id==='start')||buttons[0]).click()
 }
 }
 const axis=i=>Math.abs(pad.axes[i])>.18?pad.axes[i]:0
 const out={x:axis(0),z:axis(1),aim:axis(2)||axis(3)?Math.atan2(axis(3),axis(2)):null,shoot:down[7],jump:edge(0),recall:edge(2)}
 previous=down
 return active?out:null
}
