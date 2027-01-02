import {passable} from './map.js'
// 沿住户使用的地面走。在渡口附近按需铺一张步行网，石板优先，禁止隔墙指路。
export const destinations=[
 ['柳窝',-35.69,-7.28,-36.05,.674,-7.245],
 ['柳下人家',-37.91,-11.04,-37.77,1.05,-12.56],
 ['凉廊',-46,-12,-49,.86,-12],
 ['橘帘',-41.83,-9.2,-40.7,1.09,-9.2],
 ['临汊窗',-37.06,1.2,-35.1,1.04,1.2],
 ['早市',-26.55,-6.68,-27.25,.93,-6.79],
 ['栈桥',-40,-16.41,-40.35,.716,-17.07]
]
import {willowRoute} from './lanes.js'
const paths=[
 [...willowRoute, destinations[0].slice(1,3)],
 [[-40,-11.68],[-40,-8.23],[-37.91,-8.23],[-37.91,-9.22],[-37.91,-11.04]],
 [[-45,-12],[-44.39,-11.25],[-44.39,-9.2],[-43.6,-9.2],[-41.83,-9.2]],
 [[-40,-8.23],[-40,-4],[-39.24,-2],[-39.24,1.2],[-38.8,1.2],[-37.06,1.2]],
 [[-40,-4],[-36.5,-4],[-27.5,-4],[-26.55,-4],[-26.55,-6.68]],
 [[-40,-11.68],[-40,-14.15],[-40,-16.41]],
 [[-35.76,-9.24],[-35.78,-8.12],[-35.75,-7.24]],
 [[-35.69,-7.28],[-35.79,-5.78],[-36.5,-4]],
 [[-49,-12],[-46,-12]]
]
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export function clear(floor,[x,z],[u,v]){
 const n=Math.ceil(Math.hypot(u-x,v-z)/.22)||1
 for(let i=0;i<n;i++)if(!passable(floor,x+(u-x)*i/n,z+(v-z)*i/n,x+(u-x)*(i+1)/n,z+(v-z)*(i+1)/n))return false
 return true
}
export function footpaths(floor){
 const points=[],edges=[]
 function node(p){
  const k=points.findIndex(q=>dist(q,p)<.001)
  if(k>=0)return k
  points.push(p);edges.push([]);return points.length-1
 }
 for(const row of paths)for(let j=1;j<row.length;j++){
  const a=node(row[j-1]),b=node(row[j])
  if(!clear(floor,points[a],points[b]))continue
  edges[a].push(b);edges[b].push(a)
 }
 const cache=new Map()
 return (x,z,g)=>{
  if(!g||x< -51||x> -23||z< -18||z>4)return []
  if(!cache.has(g)){
   const d=points.map(()=>Infinity),next=[],queue=[node(g.slice(1,3))]
   d[queue[0]]=0
   for(let i=0;i<queue.length;i++)for(const k of edges[queue[i]]){
    const j=queue[i],v=d[j]+dist(points[j],points[k])
    if(v<d[k]){d[k]=v;next[k]=j;queue.push(k)}
   }
   cache.set(g,{d,next})
  }
  const {d,next}=cache.get(g),src=[x,z]
  const candidates=points.map((p,k)=>({k,r:dist(src,p)})).filter(o=>o.r<6&&isFinite(d[o.k]))
  candidates.sort((a,b)=>1.12*(a.r-b.r)+d[a.k]-d[b.k])
  const first=candidates.find(({k})=>clear(floor,src,points[k]))
  const path=[]
  for(let i=first?.k;i!==undefined;i=next[i])path.push(points[i])
  return path
 }
}
