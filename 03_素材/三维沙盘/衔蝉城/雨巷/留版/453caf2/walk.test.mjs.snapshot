import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {profile,roof} from '../../../../skill/m3d/05_技术实践/可复用代码与测试/雨巷/eaves.mjs'
import {inside} from '../../../../skill/m3d/05_技术实践/可复用代码与测试/雨巷/rain.mjs'
import {runs,height,run,rise,count,stops,controller,turn,low,approach} from './street.js'
import {Scene} from 'three'
// residents.js only needs the contact shadow gradient at module load.
globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})}
const {build}=await import('./scene.js')
const scene=new Scene()
const {cats,blocks,cover,drops}=build(scene,{rgb:()=>[1,1,1],fur(){},shade(){}})
const nav=controller(blocks),{p}=nav
test('Stable stops and unobstructed central walk',()=>{
 stops.forEach((s,i)=>{nav.place(i);assert(nav.valid(p.x,p.n),s[0])})
 for(const x of [-.036,0,.042,1.038]){
  for(let n=low;n<turn;n+=.01)assert(nav.valid(x,n),JSON.stringify([x,n,blocks.filter(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(n-b)<d)]))
 }
 nav.place(0)
 nav.move(1,0,42)
 assert(p.n>31.38&&p.n<=turn)
 nav.move(-1,0,43)
 assert(p.n<low+.03&&p.n>=low)
})
test('Every step and the parallel ramp join the landing',()=>{
 let z=0
 for(const f of runs){
  assert(Math.abs(height(f-.014)-z)<1e-6)
  for(let j=0;j<count;j++){
   z+=rise
   assert(Math.abs(height(f+(j+.5)*run)-z)<1e-6)
   assert(Math.abs(height(f+(j+1)*run*1.74,1.1)-z)<1e-6)
  }
  assert(Math.abs(height(f+count*run*1.74)-z)<1e-6)
 }
})
test('Yaw rotates WASD, pitch does not affect speed, diagonal normalized',()=>{
 for(const yaw of [0,.67,1.57,Math.PI,-2.2]){
  for(const [f,s] of [[1,0],[0,-1],[-1,-1],[1,1]]){
   Object.assign(p,{x:0,n:0,pitch:1.32,yaw})
   nav.move(f,s,.57)
   const a=yaw+Math.atan2(s,f)
   assert(Math.abs(p.x-.57*Math.sin(a))<1e-6)
   assert(Math.abs(p.n-.57*Math.cos(a))<1e-6)
  }
 }
})
test('Aisles can rejoin the centre on both sides of the rail',()=>{
 for(const x of [-1.6,-1.28,-.2,.72,1.08,1.54])for(let n=low+.15;n<turn;n+=.171){
  if(!nav.valid(x,n))continue
  Object.assign(p,{x,n})
  const path=approach(nav)
  assert(path.length&&path.at(-1).x===0,[x,n].join(','))
  assert(path.every(q=>nav.valid(q.x,q.n)))
 }
})
test('Ridge, corner and runoff share the profile in local and rotated coordinates',()=>{
 assert.deepEqual(profile(0,0,2,1,1),[0,0,1])
 assert.deepEqual(profile(1,1,2,1,1),[2,1,.23])
 const point=roof({quad(){},rod(){}},{origin:[2,6,3],span:2,depth:1,rise:1,angle:Math.PI/2})
 assert.deepEqual(point(0,1),[1,6,3])
 assert(inside(-2,.3,[-1,-3,0,2]))
 assert(cover.some(c=>inside(0,15.97,c)))
 assert(!cover.some(c=>inside(0,0,c)))
 for(const [x,n,h] of drops)assert(h>height(n,x))
})
test('Resident variety, attached faces and finite geometry',()=>{
 assert.equal(cats.length,11)
 for(const c of cats)assert(c.lids.parent===c.head&&c.head.parent===c.root)
 scene.traverse(o=>{if(o.isMesh)assert(o.geometry.attributes.position.array.every(Number.isFinite))})
})
test('Single-file build without external scripts or assets',()=>{
 const html=readFileSync(new URL('衔蝉城·雨巷.html',import.meta.url),'utf8')
 assert(!/<script[^>]+src|<link[^>]+https?:|\/\*RAIN\*\//.test(html))
 assert.equal(html.split('</script>').length,2)
})
