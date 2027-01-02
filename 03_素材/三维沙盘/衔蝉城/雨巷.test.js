import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {profile,roof} from '../../../skill/m3d/05_技术实践/可复用代码与测试/雨巷/eaves.mjs'
import {inside} from '../../../skill/m3d/05_技术实践/可复用代码与测试/雨巷/rain.mjs'
import {m,N,north,landings,risers} from './雨巷/anchor.js'
import {lookDelta} from '../共同营造/视向.mjs'
import {promenade} from './promenade.js'
import {Scene} from 'three'
// residents.js only needs the contact shadow gradient at module load.
globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})}
const {build}=await import('./雨巷/scene.js')
const scene=new Scene()
const deck=[2,4,10,18,27,37]
const {cats,blocks,cover,drops,signs,height}=build(scene,{rgb:()=>[1,1,1],fur(){},shade(){}},deck)
test('Four flights meet the existing streets at the same heights',()=>{
 const {flights}=landings(deck)
 assert.equal(flights.length,4)
 for(const {i,start,steps,run} of flights){
  assert.equal(steps,risers(deck[i],deck[i+1]))
  assert(Math.abs(north(start)-(22*i+6))<1e-6)
  for(let j=0;j<steps;j++){
   const n=start+run*(j+.5)/steps
   const expected=deck[i]+(deck[i+1]-deck[i])*(j+1)/steps
   assert(Math.abs(height(n)/m+deck[1]-expected)<1e-6)
  }
  assert(Math.abs(height(start+run+.001)/m+deck[1]-deck[i+1])<1e-6)
 }
})
test('Open central walk and three junctions through the new scenery',()=>{
 function clear(x,n){
  assert(!blocks.some(([a,b,w,d])=>Math.abs(x*m-a)<w&&Math.abs(N(n)-b)<d),[x,n].join(','))
 }
 for(const x of [-.32,0,.32])for(let n=18;n<=110;n+=.05)clear(x,n)
 for(const n of [20.49,67,110])for(let x=-8;x<=0;x+=.04)clear(x,n)
})
test('Drag right and up along a route in both directions',()=>{
 const {right,up}=lookDelta(80,-42,.005,.004)
 const trail=promenade([{x:0,y:0,h:0},{x:0,y:12,h:0}])
 for(const d of [-1,1]){
  const {aim}=trail.view(6,d,-right,up)
  assert(aim[0]*d<0&&aim[2]<.64)
 }
})
test('Ridge, corner and runoff share the profile in local and rotated coordinates',()=>{
 assert.deepEqual(profile(0,0,2,1,1),[0,0,1])
 assert.deepEqual(profile(1,1,2,1,1),[2,1,.23])
 const point=roof({quad(){},rod(){}},{origin:[2,6,3],span:2,depth:1,rise:1,angle:Math.PI/2})
 assert.deepEqual(point(0,1),[1,6,3])
 assert(inside(-2,.3,[-1,-3,0,2]))
 assert(cover.some(c=>inside(0,N(48),c)))
 assert(!cover.some(c=>inside(0,0,c)))
 for(const [x,n,h] of drops)assert(h>height(n,x))
})
test('Resident variety, attached faces and finite geometry',()=>{
 assert.equal(cats.length,8)
 for(const c of cats)assert(c.lids.parent===c.head&&c.head.parent===c.root)
 scene.traverse(o=>{if(o.isMesh)assert(o.geometry.attributes.position.array.every(Number.isFinite))})
})
test('Market serves fish soup and the tea house keeps its sign',()=>{
 const labels=signs.map(sign=>sign.text)
 assert(labels.includes('魚白湯')&&labels.includes('香盞'))
 for(const label of labels)assert.doesNotMatch(label,/酒/)
})
test('Single-file build without external scripts or assets',()=>{
 const html=readFileSync(new URL('衔蝉城.html',import.meta.url),'utf8')
 assert(!/<script[^>]+src|<link[^>]+https?:|\/\*RAIN\*\//.test(html))
 assert.equal(html.split('</script>').length,2)
})
