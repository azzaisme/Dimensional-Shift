import {tau} from './math.js'
function solid(n,box=false){
 const points=[],faces=[]
 for(let j=0;j<(box?2:1);j++)for(let i=0;i<n;i++){
 const a=tau*i/n
 points.push([Math.cos(a),box?(j?-.76:.76):0,Math.sin(a)])
 }
 if(!box)points.push([0,1.27,0],[0,-1.27,0])
 for(let i=0;i<n;i++){
 let k=(i+1)%n
 if(box)faces.push([i,k,k+n,i+n])
 else faces.push([i,k,n],[k,i,n+1])
 }
 if(box)faces.push([0,1,2,3],[7,6,5,4])
 return {points,faces}
}
export const presets=[solid(3),solid(4),solid(4,true),icosahedron()]
export function polygon(n,a,r){return Array.from({length:n},(_,i)=>[Math.cos(a+i*tau/n)*r,Math.sin(a+i*tau/n)*r])}

function icosahedron(){
 const points=[[0,1.12,0],[0,-1.12,0]],faces=[]
 for(let i=0;i<10;i++){
 const a=i*tau/10
 points.push([Math.cos(a),i%2?-.5:.5,Math.sin(a)])
 faces.push([i+2,(i+1)%10+2,(i+2)%10+2],[i%2,i+2,(i+2)%10+2])
 }
 return {points,faces}
}
for(let shape of presets){
 shape.edges=[]
 for(let f of shape.faces)f.forEach((i,n)=>{
 const k=f[(n+1)%f.length]
 if(!shape.edges.some(([a,b])=>a===i&&b===k||a===k&&b===i))shape.edges.push([i,k])
 })
}
