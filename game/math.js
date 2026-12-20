export const tau=Math.PI*2, clamp=(v,l,h)=>Math.max(l,Math.min(h,v)), mix=(a,b,t)=>a+(b-a)*t
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const angle=(a,b)=>Math.atan2(b.z-a.z,b.x-a.x)
