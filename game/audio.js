import {atlas} from './campaign.js'
let ctx,master,noise,lastPickup=0,chain=0
export let muted=false
export function unlock(){
 if(!window.AudioContext)return
 if(!ctx){
 ctx=new AudioContext()
 master=ctx.createGain();master.gain.value=muted?0:1;const limiter=ctx.createDynamicsCompressor()
 limiter.threshold.value=-14;limiter.ratio.value=6;limiter.attack.value=.003
 master.connect(limiter);limiter.connect(ctx.destination)
 noise=ctx.createBuffer(1,ctx.sampleRate*.4,ctx.sampleRate)
 const a=noise.getChannelData(0)
 for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
 }
 if(ctx.state==='suspended')ctx.resume()
}
export function mute(){
 muted=!muted
 if(master)master.gain.setTargetAtTime(muted?0:1,ctx.currentTime,.004)
}
export function play(event,n){
 if(!ctx||muted||!atlas.volume)return
 let t=ctx.currentTime
 function tone(a,b,d,g=.08,type='sine'){
 let gain=ctx.createGain(),s
 if(type==='noise'){
 s=ctx.createBufferSource();s.buffer=noise
 let f=ctx.createBiquadFilter();f.frequency.value=a;s.connect(f);f.connect(gain)
 }else{
 s=ctx.createOscillator();s.type=type;s.frequency.value=a;s.frequency.exponentialRampToValueAtTime(b,t+d);s.connect(gain)
 }
 gain.gain.value=g*atlas.volume/100;gain.gain.exponentialRampToValueAtTime(.0001,t+d)
 gain.connect(master);s.start();s.stop(t+d)
 }
 switch(event){
 case 'kill':{
 const pitch=220*[1,1.5,2,2.5,3,4,5,6][Math.min(7,n-1)]
 tone(180,42,.21,.25);tone(2900,80,.13,.21,'noise')
 tone(pitch,pitch*1.02,.34,.14,'triangle');break
 }
 case 'drive':
 tone(90,30,.7,.4);tone(3000,90,.3,.25,'noise')
 for(const f of [110,165,220])tone(f,f*4,.68,.07,'sawtooth')
 break
 case 'rail':tone(760,110,.11,.08,'sawtooth');tone(110,48,.13,.13);break
 case 'recall':tone(140,1650,.43,.12,'triangle');tone(400,2000,.22,.06);break
 case 'shoot':tone(1150+500/n,80,.18,.14,'triangle');tone(3500,50,.065,.12,'noise');break
 case 'node':chain=t-lastPickup<.4?(chain+1)%8:0;lastPickup=t;tone(480*1.12**chain,960*1.12**chain,.24);break
 case 'up':for(let f of [55,82,110,440,660])tone(f,f*2,.85,.12);break
 case 'down':tone(650,42,.58,.14,'triangle');break
 case 'slam':tone(140,24,.6,.35);tone(700,30,.38,.55,'noise');break
 case 'jump':tone(130,650,.32);break
 default:tone(2400,100,.22,.24,'noise');tone(880,230,.21)
 }
}

// A sixteenth-note clock keeps all layers on the same downbeat.
let beat=0,nextNote=0
export function music(n,streak,drive){
 if(!ctx||muted||!atlas.volume)return
 const now=ctx.currentTime
 if(nextNote<now)nextNote=now
 while(nextNote<now+.09){
 const at=nextNote,step=beat%16,root=[55,43.654,65.406,49][Math.floor(beat/16)%4]
 function voice(f,len,level,wave='sine',end=f){
 const osc=ctx.createOscillator(),gain=ctx.createGain()
 osc.type=wave;osc.frequency.setValueAtTime(f,at)
 osc.frequency.exponentialRampToValueAtTime(end,at+len)
 gain.gain.setValueAtTime(.0001,at)
 gain.gain.linearRampToValueAtTime(level*atlas.volume/100,at+.009)
 gain.gain.exponentialRampToValueAtTime(.0001,at+len)
 osc.connect(gain);gain.connect(master);osc.start(at);osc.stop(at+len)
 }
 if(step%4===0)voice(root*2,.4,.054,'sine',root)
 if(n>=3||streak>=2||drive){
 if(step%4===0)voice(145,.22,.12,'sine',36)
 if(step%4===2)voice(6100,.045,.012,'triangle',3300)
 if(step%8===4)voice(310,.12,.025,'triangle',100)
 }
 if(n>=6){
 if(step%2===0)voice(root*[4,6,8,9,12,8,6,9][step/2],.32,.028,'triangle')
 if([0,3,6,10,12].includes(step))voice(root,.31,.066,'triangle')
 if(step===0)for(const k of [2,3,4.5])voice(root*k,1.9,.029)
 }
 if(drive){
 voice(root*[2,4,3,6][step%4],.14,.045,'sawtooth')
 if(step%4===2)voice(190,.19,.14,'sine',42)
 }else if(streak>=3&&step%2)voice(root*8,.08,.032,'triangle')
 if(n>=13&&step%2)voice(root*[8,12,16,18][(step>>1)%4],.21,.014,'sawtooth')
 beat++;nextNote+=60/156/4
 }
}
