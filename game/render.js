import {atlas,worlds} from './campaign.js'
import {profile,styles} from './progress.js'
import {tau} from './math.js'
import {presets,polygon} from './geometry.js'
const canvas=document.querySelector('canvas'), gl=canvas.getContext('webgl2',{alpha:false,antialias:true})
if(!gl)throw Error('WebGL 2 required')
const program=gl.createProgram()
function shader(type,src){
 const s=gl.createShader(type); gl.shaderSource(s,'#version 300 es\n'+src);gl.compileShader(s)
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
 gl.attachShader(program,s)
}
shader(gl.VERTEX_SHADER,`
layout(location=0) in vec2 pos;
layout(location=1) in vec4 color;
layout(location=2) in vec2 uv;
uniform vec2 size;
out vec4 c; out vec2 u;
void main(){gl_Position=vec4(pos/size*vec2(2,-2)+vec2(-1,1),0,1); c=color;u=uv;}`)
shader(gl.FRAGMENT_SHADER,`
precision highp float;
in vec4 c;in vec2 u;out vec4 frag;
uniform vec3 tint;uniform vec2 size,origin,hero;uniform float shift;uniform float pitch,stepSize,menu,dpr,rotation;
void main(){
 if(u.x>2.){
 vec2 screen=vec2(gl_FragCoord.x,size.y*dpr-gl_FragCoord.y)/dpr;
 vec2 p=screen-origin;
 float dist=length(p/size.y);
 vec2 g=vec2(p.x,p.y/pitch)/stepSize;
 vec2 radial=(screen-hero)/vec2(stepSize,stepSize*pitch);
 float ripple=length(radial)-(1.-shift)*8.;
 float pulse=exp(-ripple*ripple*2.)*shift;
 g+=radial*.085*pulse;
 g=mat2(cos(rotation),-sin(rotation),sin(rotation),cos(rotation))*g;
 vec2 lines=abs(fract(g-.5)-.5)/fwidth(g);
 float grid=1.-smoothstep(.0,.96,min(lines.x,lines.y));
 float stage=exp(-dot(p/size,p/size)*10.);
 float spot=exp(-dot(p/size,p/size)*28.);
 float fade=mix(stage,exp(-dist*dist*4.)*smoothstep(.15,.59,screen.x/size.x),menu);
 vec3 col=vec3(.019,.026,.039)+fade*vec3(.041,.052,.062);
 col+=grid*tint*(.023+.22*fade+.32*spot);
 float grain=fract(sin(dot(floor(screen),vec2(12.9898,78.233)))*43758.);
 frag=vec4(col+grain*.022+vec3(.05,.24,.3)*pulse,1.);
 }else if(u.x < -2.){
 // A dark contact patch with a softer penumbra at greater heights.
 vec2 q=abs(u+vec2(4.,0.));
 float d=mix(length(q),q.x+q.y,c.r);
 frag=vec4(.003,.005,.012,c.a*(1.-smoothstep(.77-c.g,.98,d)));
 }else{float f=max(0.,1.-length(u));frag=vec4(c.rgb,c.a*f*f*f);}
}`)
gl.linkProgram(program);gl.useProgram(program)
const data=new Float32Array(8*240000),buffer=gl.createBuffer()
gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW)
for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===1?4:2,gl.FLOAT,false,32,[0,8,24][i])}
let j=0,w,h,scale,ox,oy,sin,cos,time,home
const cyan=[.29,.84,1],white=[.88,1,1],black=[0,.004,.02],pink=[1,.12,.83],red=[1,.17,.19],gold=[1,.48,.05]
const colors=[gold,pink,gold,[.62,.25,1],red,[1,.32,.09]]
function v(x,y,c,a,u=0,b=0){
 if(j===data.length)flush()
 data[j++]=x;data[j++]=y;data[j++]=c[0];data[j++]=c[1];data[j++]=c[2];data[j++]=a;data[j++]=u;data[j++]=b
}
function quad(x,y,r,c,a,b=0,k=r){
 v(x-r,y-k,c,a,b-1,-1);v(x+r,y-k,c,a,b+1,-1);v(x+r,y+k,c,a,b+1,1)
 v(x-r,y-k,c,a,b-1,-1);v(x+r,y+k,c,a,b+1,1);v(x-r,y+k,c,a,b-1,1)
}
function line(x,y,X,Y,c,a,d=1){
 let dx=X-x,dy=Y-y,s=d*.5/(Math.hypot(dx,dy)||1),i=dy*s,l=-dx*s
 v(x+i,y+l,c,a);v(X+i,Y+l,c,a);v(X-i,Y-l,c,a)
 v(x+i,y+l,c,a);v(X-i,Y-l,c,a);v(x-i,y-l,c,a)
}
function neon(x,y,X,Y,c,d=1,a=1){
 line(x,y,X,Y,c,.06*a,d*11);line(x,y,X,Y,c,.19*a,d*4)
 line(x,y,X,Y,c,a,d*1.65);line(x,y,X,Y,white,a*.86,d*.68)
}
function dot(x,y,r,c){
 quad(x,y,r*8,c,.6);quad(x,y,r*3,c,1);quad(x,y,r*1.9,white,2)
}
function ring(x,y,r,c,a=.7,d=1,part=1){
 for(let i=0;i<80*part;i++){
 const t=i*tau/80,k=t+tau/80
 line(x+r*Math.cos(t),y+r*sin*Math.sin(t),x+r*Math.cos(k),y+r*sin*Math.sin(k),c,a,d)
 }
}
function shadow(x,y,r,height,angular=false){
 const lift=Math.min(1,height/3)
 quad(x,y,r*1.75,black,.65,0,r*1.75*sin)
 quad(x,y,r*(1+.2*lift),[angular?1:0,.08+.55*lift,0],.96-.28*lift,-4,r*sin*(.92+.2*lift))
}
function crystal(x,y,r,c,id=1,rot=time*.42,flash=false){
 let {points,faces}=presets[id]
 const p=points.map(([a,b,z])=>{
 const X=a*Math.cos(rot)-z*Math.sin(rot),Z=z*Math.cos(rot)+a*Math.sin(rot)
 return [x+r*X,y+r*(Z*sin-b*cos),Z*cos+b*sin]
 })
 const d=r<12?Math.max(.3,r*.061):Math.max(.85,r*.016)
 quad(x,y,r*3.6,c,r<12?.46:.31)
 quad(x,y,r*1.55,c,.115)
 for(const face of faces){
 const [A,B,C,D]=face.map(i=>p[i])
 // Convex presets have outward face normals parallel to face centers.
 let nx=0,ny=0,nz=0
 for(const i of face){
 const [u,v,w]=points[i]
 nx+=u*Math.cos(rot)-w*Math.sin(rot);ny+=v;nz+=w*Math.cos(rot)+u*Math.sin(rot)
 }
 const length=Math.hypot(nx,ny,nz)
 const key=Math.max(0,(-.65*nx+.72*ny+.24*nz)/length)
 const facing=(ny*cos+nz*sin)/length
 const light=(.13+.49*key+.16*(1-Math.abs(facing)))*(facing<0?.32:1)*(id===3?.65:1)
 const paint=(a,b,e)=>{v(a[0],a[1],flash?white:c,light*.85);v(b[0],b[1],flash?white:c,light*.64);v(e[0],e[1],flash?white:c,light*.66)}
 paint(A,B,C);if(D)paint(A,C,D)
 }
 for(let [i,k] of presets[id].edges){
 let A=p[i],B=p[k]
 neon(A[0],A[1],B[0],B[1],c,d,A[2]+B[2]<-.25?.28:(r<32?.79:.93))
 }
 for(let [X,Y,Z] of p)dot(X,Y,d*(Z<0?1.25:2.5),c)
 quad(x,y,r*.92,c,.085)
}
function flat(x,y,r,n,a,c,flash=false){
 const p=polygon(n,a,r).map(([u,b])=>[x+u,y+b*sin])
 quad(x,y,r*2.6,c,.44)
 for(let i=0;i<n;i++){
 const [X,Y]=p[i],[U,V]=p[(i+1)%n]
 v(X,Y,c,.55);v(U,V,c,.45);v(x,y,flash?white:c,flash?1:.03)
 neon(X,Y,U,V,c,Math.max(1,r*.058))
 dot(X,Y,r*.054,c)
 }
}
function flush(){
 gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,j)
 gl.drawArrays(gl.TRIANGLES,0,j/8);j=0
}
function backdrop(){
 const r=Math.min(w*.116,h*.188),x=ox,y=oy-r*1.45+Math.sin(time*1.6)*r*.06
 for(let i=1;i<310;i++){
 const X=(Math.sin(i*74)*.5+.5)*w,Y=((i*.618034+1-time*.009%1)%1)*h
 quad(X,Y,1+i%4,i%7?cyan:pink,(.2+.18*Math.sin(i+time))*(X/w+.1))
 }
 quad(x,oy,3*r,cyan,.22,0,r*1.25)
 flush();gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
 shadow(x,oy,r*.82,0)
 shadow(x+1.47*r,y-.52*r+Math.sin(time+1.47*3)*r*.06,r*.44,0,true)
 flush();gl.blendFunc(gl.SRC_ALPHA,gl.ONE)
 for(let i=0;i<3;i++)ring(x,oy,r*(.7+i*.19),cyan,.48-i*.13,1.25)
 for(let i=0;i<60;i++){
 let a=i*tau/60+time*.27
 line(x+r*1.2*Math.cos(a),oy+r*1.2*sin*Math.sin(a),x+r*1.25*Math.cos(a),oy+r*1.25*sin*Math.sin(a),cyan,.55,1.4)
 }
 const items=[[-1.48,-1.05,.3,1],[1.47,-1.14,.42,4],[1.71,.46,.29,1],[-1.48,1.19,.21,2]]
 for(let [a,b,s,t] of items){
 let X=x+r*a,Y=y+r*b+Math.sin(time+a*3)*r*.06,c=colors[t]
 if(t===4)crystal(X,Y,r*s,c,0,time*.32)
 else flat(X,Y,r*s,t===1?3:4,t===1?(a>0?3.5:.6):time*.4,c)
 for(let i=1;i<18;i++)quad(X+(a>0?1:-1)*r*(i*.027+.1),Y+Math.sin(i*14+time)*r*.09,3,c,.8-i*.04)
 }
 for(let i=0;i<10;i++){
 let a=i*2.4,X=x+r*Math.cos(a)*(1.3+i%3*.45),Y=y+r*(.48+Math.sin(a)*1.51+.08*Math.cos(time+i))
 crystal(X,Y,r*(.028+i%3*.012),cyan,2,a+time)
 }
 for(let i=0;i<80;i++){
 let a=i*7.13+time*.14,q=(i*.618+time*.17)%1
 quad(x+Math.cos(a)*r*(1.25-q*.8),oy-q*r*2.6,2+i%5,cyan,Math.sin(q*3.14)*.9)
 }
 crystal(x,y,r,cyan,1,.32+time*.28)
}
const uniform=name=>gl.getUniformLocation(program,name)
// The sprite, mouse picking and target brackets share a projected center.
function enemyLift(e){
 return cos*scale*(e.y+(e.type===4?1.92:e.type===5?2.53:.38))
}
// Preview the first direct hit. Reflections and portals end the straight path.
export function firstTarget(g){
 const a=Math.cos(g.aim),b=Math.sin(g.aim)
 let best=Infinity,target=null
 function check(o,r){
 const x=o.x-g.p.x,z=o.z-g.p.z,d=x*a+z*b,side=x*b-z*a
 if(d<=0||Math.abs(side)>=r)return
 const entry=d-Math.sqrt(r*r-side*side)
 if(entry<best){best=entry;target=o}
 }
 for(const e of g.enemies)if(e.hp>0)check(e,e.r+.22)
 for(const f of g.fields){
 if(f.kind==='plate'&&!f.dead)check(f,.89)
 if(f.kind==='gate'&&!f.dormant)check(f,1)
 if(f.kind==='rail'&&a){
 const d=(f.x-g.p.x)/a
 if(d>0&&d<best&&Math.abs(g.p.z+b*d)<f.span){best=d;target=null}
 }
 }
 return target?.kind==='gate'?null:target
}
function sight(x,y,r){
 const arm=Math.min(11,r*.48)
 for(const i of [-1,1])for(const k of [-1,1]){
 const u=x+i*r,v=y+k*r
 for(const [color,width] of [[black,4],[white,2]]){
 line(u,v,u-i*arm,v,color,1,width)
 line(u,v,u,v-k*arm,color,1,width)
 }
 }
}
export function draw(g,t,mode){
 const tint=styles[profile.style][1]
 for(let i=0;i<3;i++)cyan[i]=parseInt(tint.slice(i*2+1,i*2+3),16)/255
 w=innerWidth;h=innerHeight;time=t;home=mode==='home'
 const dpr=Math.min(devicePixelRatio,2)
 if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
 canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);gl.viewport(0,0,canvas.width,canvas.height)
 }
 const pitch=home?.55:Math.PI/2-g.tilt*.78
 sin=Math.sin(pitch);cos=Math.cos(pitch)
 scale=Math.min(w/31,h/19)*(1-.035*g.tilt)
 const p=g.p
 ox=home?(w/h<.8?w*.53:w*.716):w/2-(p.x*.09+Math.cos(g.aim)*.15)*scale+(atlas.motion?g.shake:0)*Math.sin(t*143)
 oy=home?(w/h<.8?h*.765:h*.705):h/2-(p.z*.085+Math.sin(g.aim)*.15)*scale*sin+(atlas.motion?g.shake:0)*Math.cos(t*179)
 const theme=g.run?worlds[g.run.chapter][1]:'#c7e1f0'
 const rgb=[1,3,5].map(i=>parseInt(theme.slice(i,i+2),16)/255)
 gl.uniform3fv(uniform('tint'),rgb)
 gl.uniform2f(uniform('hero'),ox+p.x*scale,oy+p.z*scale*sin)
 gl.uniform1f(uniform('shift'),home||!atlas.flash?0:g.shift/.6)
 gl.uniform2f(uniform('size'),w,h);gl.uniform2f(uniform('origin'),ox,oy)
 for(let [name,value] of Object.entries({pitch:sin,stepSize:home?h*.092:scale*1.5,menu:+home,dpr,rotation:(home?1:g.tilt)*.7854}))gl.uniform1f(uniform(name),value)
 gl.disable(gl.BLEND);quad(w/2,h/2,w+h,black,1,5);flush()
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE)
 if(home){backdrop();flush();return}
 const X=o=>ox+o.x*scale,Y=o=>oy+o.z*scale*sin
 for(const f of g.fields){
 const x=X(f),y=Y(f),r=scale
 switch(f.kind){
 case 'beacon':
 ring(x,y,r*1.55,[.18,.95,1],.9,2);ring(x,y,r*1.75,[.18,.95,1],.55)
 ring(x,y,r*1.55,white,1,3,g.task===1?g.marks/3:g.marks/(g.task===5?18:8))
 ring(x,y,r*.9,[.18,.95,1],.8,2);break
 case 'well':
 ring(x,y,r,rgb,f.cd>0?.25:.86,2)
 if(f.cd<=0){quad(x,y,2*r,rgb,.42);flat(x,y,r*.55,6,t,rgb)}
 break
 case 'rail':{
 const h=(f.span||0)*r*sin
 if(h>0)neon(x,y-h,x,y+h,pink,2)
 dot(x,y-h,3,pink);dot(x,y+h,3,pink);break
 }
 case 'plate':flat(x,y,r,4,.785,rgb);ring(x,y,r*.35,white,.8,2,f.hp/3);break
 case 'prism':flat(x,y,r,3,t*.6,rgb);ring(x,y,r,rgb,.5);break
 case 'star':for(let i=0;i<6;i++)ring(x,y,r*(.65+(i+t)%6*.5),rgb,.38,1.2);break
 case 'mirror':flat(x,y,p.r*r,5,-t,red);break
 case 'gate':if(f.dormant)break;for(let i=0;i<3;i++)ring(x,y,r*(.5+i*.28),[.66,.23,1],.82,2);break
 case 'echo':ring(x,y,r*1.75,red,.9,2);ring(x,y,r*1.75*f.cd,red,.55,2);break
 }
 }
 const boss=g.enemies.find(e=>e.type===5)
 for(const wall of g.walls){
 const {vertical,lo,hi,at}=wall
 const live=boss?.state==='attack'
 const pos=v=>vertical?{x:at,z:v}:{x:v,z:at}
 const a=pos(lo),b=pos(hi)
 if(live)neon(X(a),Y(a),X(b),Y(b),red,4)
 else for(let k=lo;k<hi;k+=.52){
 const u=pos(k),v=pos(Math.min(k+.32,hi))
 neon(X(u),Y(u),X(v),Y(v),gold,1.8,.65+.3*Math.cos(t*17))
 }
 for(const end of [a,b])dot(X(end),Y(end),4,live?red:gold)
 }
 for(let s of [-1,1]){
 neon(ox-13*scale,oy+s*8*scale*sin,ox+13*scale,oy+s*8*scale*sin,cyan,1,.20)
 neon(ox+s*13*scale,oy-8*scale*sin,ox+s*13*scale,oy+8*scale*sin,cyan,1,.20)
 }
 for(let o of [p,...g.enemies]){
 let r=o.r*scale
 const spill=o===p?cyan:colors[o.type]
 quad(X(o),Y(o),r*3.8,spill,.19/(1+o.y),0,r*3.8*sin)
 if(o.state==='warn'&&(o.type!==5||!g.walls.length)){
 if(o.type===1)neon(X(o),Y(o),X(o)+Math.cos(o.a)*scale*6,Y(o)+Math.sin(o.a)*scale*6*sin,pink,1,.48)
 else ring(X(o),Y(o),scale*(o.type>=4?3.6:1),red,.9,2)
 }
 }
 flush();gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
 for(let o of [p,...g.enemies]){
 if(o===p&&!p.n)continue
 shadow(X(o),Y(o),o.r*scale*(o.type===4?1.15:.97),o.y,o.type===4||o.type===3)
 }
 for(let o of g.nodes)shadow(X(o),Y(o),scale*.17,o.y)
 flush();gl.blendFunc(gl.SRC_ALPHA,gl.ONE)
 for(let o of g.fx){
 if(o.to){
 for(let i=0;i<5;i++){
 const u=i/5,v=(i+1)/5,dx=X(o.to)-X(o),dy=Y(o.to)-Y(o)
 neon(X(o)+dx*u,Y(o)+dy*u+Math.sin(i*7)*5,X(o)+dx*v,Y(o)+dy*v+Math.sin((i+1)*7)*5,cyan,2,o.life/o.max)
 }
 }else if(o.trail)quad(X(o),Y(o),scale*.84,cyan,o.life/o.max)
 else if(o.radius)ring(X(o),Y(o),o.radius*scale*(1-o.life/o.max),o.c,o.life/o.max,2)
 else line(X(o),Y(o),X(o)-o.dx*scale*.044,Y(o)-o.dz*scale*.044*sin,o.c,o.life/o.max,1.6)
 }
 for(let o of g.nodes)if(o.spent||o.orbit)ring(X(o),Y(o),scale*.33,cyan,.84,1.2)
 for(let o of g.nodes)if(o.life>2||o.life%.25>.08){
 const x=X(o),y=Y(o)-scale*cos*(o.y+.43),r=Math.max(4,scale*.19)
 const mint=[.12,1,.77]
 quad(x,y,r*4,mint,.42)
 for(const a of [-1,1])for(const b of [-1,1])line(x+a*r,y,x,y+b*r*1.18,mint,1,1.7)
 }
 const hullHeight=cos*scale*(p.y+2.22*p.r*g.tilt)
 const target=p.n>1||g.drive?firstTarget(g):null
 if(p.n>1||g.drive){
 const reach=target?Math.hypot(target.x-p.x,target.z-p.z):3
 const lift=target&&!target.kind?enemyLift(target):0
 const dx=scale*Math.cos(g.aim),dy=scale*sin*Math.sin(g.aim)+(hullHeight-lift)/reach
 for(let d=p.r+.26;d<reach-(target?.r||.6);d+=.48){
 const x=X(p)+dx*d,y=Y(p)+dy*d-hullHeight
 line(x,y,x+.22*dx,y+.22*dy,white,target?.68:.38,1.5)
 }
 }
 for(let o of g.shots){
 let x=X(o),y=Y(o)-cos*scale*.33
 quad(x,Y(o),scale*1.85,o.bad||o.hot?gold:cyan,.27,0,scale*1.85*sin)
 if(o.returning){
 const range=Math.hypot(o.x-p.x,o.z-p.z)
 const rise=d=>Math.max(0,1-d/4)**2*(hullHeight-cos*scale*.33)
 const tail=y-o.dz*scale*sin*.095-rise(range+3.61)
 y-=rise(range)
 neon(x,y,x-o.dx*scale*.095,tail,cyan,2.7)
 dot(x,y,scale*.27,cyan)
 }else if(o.hot){
 const trail=Math.min(4-o.life,.06)
 const lift=Math.max(0,1-(4-o.life)/.09)*(hullHeight-cos*scale*.33)
 const tailLift=Math.max(0,1-(4-o.life-trail)/.09)*(hullHeight-cos*scale*.33)
 neon(x,y-lift,x-o.dx*trail*scale,y-o.dz*trail*scale*sin-tailLift,gold,2.5)
 dot(x,y-lift,scale*.25,gold)
 }else if(o.bad)dot(x,y,scale*.15,gold)
 else{
 const drop=d=>Math.max(0,1-d/.14)*(hullHeight-cos*scale*.33)
 const age=4-o.life
 const tail=y-o.dz*scale*sin*.04-drop(Math.max(0,age-.04))
 y-=drop(age)
 neon(x,y,x-o.dx*scale*.04,tail,cyan,3);flat(x,y,scale*.24,3,t*14,cyan)
 }
 }
 for(let o of g.enemies){
 let x=X(o),y=Y(o)-enemyLift(o),r=o.r*scale,c=colors[o.type],hit=atlas.flash&&(o.flash>0||o.state==='warn'&&t%.16<.08)
 if(o.flanker&&o.state==='spawn')ring(x,y,r*(1+3*o.timer),c,.75,1.5)
 if(o.special!==undefined){
 crystal(x,y,r,o.special>=8?gold:red,o.special%4,-t,hit)
 ring(x,y,r*1.5,rgb,.8,1.5)
 if(o.special===0)for(const k of g.enemies)if(k!==o&&Math.hypot(k.x-o.x,k.z-o.z)<5)line(x,y,X(k),Y(k),rgb,.45,1)
 continue
 }
 if(o.elite){ring(x,y,r*1.45,gold,.95,2);flat(x,y-r*1.6,r*.3,3,-Math.PI/2,gold)}
 if(o.type===5){

 const rage=o.hp<o.max/2
 crystal(x,y,r,rage?red:c,g.run?o.pattern%4:2,t*.87,atlas.flash&&o.flash>.05)
 crystal(x,y,r*.55,gold,1,-t*1.3)
 for(let i=0;i<4;i++){
 const a=t*1.5+i*tau/4
 flat(x+Math.cos(a)*r*1.44,y+Math.sin(a)*r*1.44*sin,r*.24,3,a,c)
 }
 }else if(o.type===4)crystal(x,y,r,c,0,t,hit)
 else if(!o.type)dot(x,y,r,hit?white:c)
 else flat(x,y,r,o.type===1?3:4,o.type===2?t*.4:o.type===3?0:o.a,c,hit)
 }
 if(p.n){
 let x=X(p),y=Y(p)-hullHeight,r=p.r*scale*(1+.22*Math.sin(p.morph*21))
 // Short wakes trace actual displacement, including recoil and cornering.
 if(atlas.motion&&g.wake){
 let endX=x,endY=y
 for(let i=0;i<g.wake.length;i++){
 const u=g.wake[i],nextX=X(u),nextY=Y(u)-cos*scale*u.height
 if(Math.hypot(nextX-endX,nextY-endY)>scale)break
 const f=1-i/9
 line(endX,endY,nextX,nextY,cyan,.29*f,Math.max(1,r*.42*f))
 line(endX,endY,nextX,nextY,cyan,.56*f,1.5*f)
 endX=nextX;endY=nextY
 }
 }
 if(g.drive){
 const phase=atlas.motion?t*6:0
 for(let k=0;k<3;k++){
 const a=phase+k*tau/3,d=r+scale*.38
 neon(x+d*Math.cos(a),y+d*Math.sin(a)*sin,x+d*Math.cos(a+.86),y+d*Math.sin(a+.86)*sin,gold,2.1)
 }
 if(atlas.flash)quad(x,y,scale*3,gold,.2)
 }
 const caught=(g.time-g.catchTime)/.24
 if(caught<1){
 ring(x,y,r*(2-caught),cyan,1-caught,2.5)
 quad(x,y,r*2.8,cyan,.65*(1-caught))
 }
 if(g.shift>0){
 for(let i=0;i<6;i++){
 const a=i*tau/6+t*4,d=r*(1+g.shift*3)
 neon(x+Math.cos(a)*r,y+Math.sin(a)*r*sin,x+Math.cos(a+.35)*d,y+Math.sin(a+.35)*d*sin,cyan,1.3,g.shift*1.4)
 }
 }
 if(p.n>=13)ring(x,y,r*(1.55+.13*Math.sin(t*8)),gold,.85,1.5)
 if(p.safe>0)ring(x,y,r*1.45,cyan,.75)
 if(p.n===1)dot(x,y,r,red)
 else if(p.n===2){
 let a=Math.cos(g.aim)*r,b=Math.sin(g.aim)*r*sin
 neon(x-a,y-b,x+a,y+b,cyan,3);dot(x+a,y+b,5,cyan);dot(x-a,y-b,4,cyan)
 }else if(p.n<=5)flat(x,y,r,p.n,g.aim,cyan)
 else crystal(x,y,r,cyan,p.n<7?0:p.n<9?1:p.n<13?2:3,t*1.3,atlas.flash&&p.morph>.12)
 }
 // Project score labels into the same space as the destroyed enemies.
 const pops=document.getElementById('pops')
 while(pops.childElementCount>g.pops.length)pops.lastChild.remove()
 g.pops.forEach((o,i)=>{
 const label=pops.children[i]||pops.appendChild(document.createElement('b'))
 const age=(g.time-o.at)/.64
 const str=(o.returned?'RECALL ':'')+'+'+o.points.toLocaleString()+(o.mult>1?' ×'+o.mult:'')
 if(label.textContent!==str)label.textContent=str
 label.style.left=Math.max(58,Math.min(w-58,X(o)))+'px'
 label.style.top=Math.max(16,Y(o)-enemyLift(o)-15-(atlas.motion?age*32:0))+'px'
 label.style.opacity=Math.min(1,(1-age)*3)
 label.style.color=o.mult===5?'#ffcd50':o.returned?'#49ffda':'white'
 })
 // Draw semantic marks last so bright particles cannot wash them out.
 flush();gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
 const size=Math.max(4,Math.min(8,scale*.17))
 const radius=e=>Math.max(8,scale*e.r*(e.type===5||e.special!==undefined||e.elite?1.63:1.16))+3
 for(const e of g.enemies){
 const x=X(e),y=Math.max(size+3,Y(e)-enemyLift(e)-radius(e)-size*.65)
 for(const [c,d] of [[black,5],[[1,.26,.31],2.6]]){
 for(const i of [-1,1])line(x+i*size,y-size*.68,x,y,c,1,d)
 }
 }
 if(target){
 const plate=target.kind==='plate'
 sight(X(target),Y(target)-(plate?0:enemyLift(target)),plate?scale:radius(target))
 }
 flush()
}
export function aim(p,x,y,enemies=[]){
 let pick=null,best=Infinity
 for(const e of enemies){
 const d=Math.hypot(x-ox-e.x*scale,y-oy-e.z*scale*sin+enemyLift(e))
 if(d<best&&d<e.r*scale*1.12){best=d;pick=e}
 }
 if(pick)return Math.atan2(pick.z-p.z,pick.x-p.x)
 return Math.atan2((y-oy)/sin-p.z*scale,x-ox-p.x*scale)
}
export {colors,cyan,red}
