// Only accept data the game can consume. Both local and portable saves go
// through this check before they are allowed to replace the live profile.
export function validateProfile(data){
 const check=ok=>{if(!ok)throw new Error('Incompatible save')}
 const int=(n,max=Number.MAX_SAFE_INTEGER,min=0)=>Number.isSafeInteger(n)&&n>=min&&n<=max
 const list=(a,max)=>Array.isArray(a)&&a.every(v=>int(v,max))
 const ranks=a=>list(a,6)&&a.length===10
 const date=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)
 check(data&&typeof data==='object'&&!Array.isArray(data))
 check(!/[<>&]/.test(JSON.stringify(data))&&!Object.hasOwn(data,'__proto__'))
 check(int(data.style,3)&&list(data.earned,5)&&Array.isArray(data.runs))
 check(data.runs.every(r=>r&&int(r.score)&&int(r.wave)&&int(r.peak)))
 const a=data.atlas
 if(a===undefined)return data // Arcade-only profiles predate the Nexus.
 check(a&&a.version===1&&!Object.hasOwn(a,'__proto__'))
 check(int(a.clear,24)&&int(a.cores)&&int(a.origin,11)&&int(a.tier,20)&&ranks(a.levels))
 check(list(a.won,39)&&list(a.secret,15)&&list(a.seen,14))
 check(Array.isArray(a.ending)&&a.ending.every(v=>v==='Dawn'||v==='Still life'))
 check(a.camera===undefined||['Auto','2D','3D'].includes(a.camera))
 check(int(a.volume,100)&&['motion','flash','assist','contrast'].every(k=>typeof a[k]==='boolean'))
 check(a.best&&typeof a.best==='object'&&!Array.isArray(a.best)&&Object.values(a.best).every(v=>int(v)))
 const cp=a.checkpoint
 if(cp===null)return data
 check(cp&&int(cp.n,Number.MAX_SAFE_INTEGER,1)&&int(cp.score)&&int(cp.peak)&&list(cp.perks,5))
 const r=cp.run
 const limits=new Map([['Story',30],['Trial',10],['Ascension',25],['Daily Anomaly',15],['Boss Rush',16],['Infinite Fractal',0],['The Void',0]])
 check(r&&(r.rescueLeft===undefined||Number.isFinite(r.rescueLeft)&&r.rescueLeft>=0&&r.rescueLeft<=65))
 check(r&&limits.has(r.kind)&&r.limit===limits.get(r.kind)&&int(r.stage,r.limit||Number.MAX_SAFE_INTEGER,1))
 check(int(r.id,r.kind==='Story'?23:r.kind==='Trial'?39:0)&&int(r.chapter,7)&&int(r.origin,11))
 check(int(r.seed,4294967295)&&date(r.day)&&int(r.tier,20)&&int(r.route,2)&&typeof r.hidden==='boolean')
 check(Number.isFinite(r.elapsed)&&r.elapsed>=0&&int(r.loot)&&int(r.credits)&&list(r.mods,119)&&ranks(r.levels))
 return data
}
