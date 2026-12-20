You are a blind playtester. Read only this guide and game/README.md, not the game source, other tests, or other player feedback. Simulate your assigned human skill realistically, using a repeatable JS controller. Write only tests/play/NAME.mjs exporting:
export default function pilot(s) {
 // called every 1/60 simulation second. Store held controls in s.memory, an object retained per run.
 // s.tick increments from 0. s.random() seeded 0..1. Read-only s.p={x,z,n,y} (position, vertices, height), s.enemies=[{x,z,r,type,state}], s.nodes=[{x,z,spent}], s.shots=[{x,z,bad,dx,dz}], s.fields=[{kind,x,z}], s.wave, s.pack, s.memory
 // arena x -13..13, z -8..8. type 5 boss. Fields of kind 'beacon' MUST be visited or followed until gone. Eliminate all enemies. Hover over fixed rings for capture. Rightward is +x, down +z.
 // movement vector x,z normalized by game. aim radians using Math.atan2(target.z-p.z,target.x-p.x), shoot held bool, jump and recall are one-frame button presses.
 return {x:0,z:0,aim:0,shoot:false,jump:false,recall:false}
}
Optional export function choose({event,options,random}) returning zero-based index of desired option (array of names) for mod, route, shop; default 0. No timing or wave cheating. Avoid getting stuck forever on one missed target by varying movement. No direct state changes. Use Node command from /workspace: node tests/play/run.mjs NAME 0 11 23
Harness will be ready shortly. Each mission is a fresh run with standard starter. Report elapsed combat, pressure and results and give independent feedback. No need to tune your bot to win. Keep your controller unchanged for retest.
