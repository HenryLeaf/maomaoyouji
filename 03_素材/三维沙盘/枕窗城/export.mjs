// A fresh process regenerates surveyed assets from the very same scene functions as the HTML.
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {houses,quay} from './houses.js'
import {hills} from './hills.js'
import {life} from './water.js'
import {paths} from './paths.js'
import {plan,ground,bank,south,snow,creek} from './land.js'
import {homes,cats,body,season,shelters,decks,walls,scene,T,moving} from './craft.js'
import boats from './资产/舟行.json' with {type:'json'}
import rooms from './资产/住窗.json' with {type:'json'}
import itinerary from './资产/行程.json' with {type:'json'}
import weather from './资产/天候.json' with {type:'json'}
const root=process.argv[2]
if(!root)throw Error('请给出空的输出目录路径')
mkdirSync(root)
const round=n=>Math.round(10000*n)/10000
function out(name,rows){
 writeFileSync(resolve(root,name+'.json'),JSON.stringify(rows,(_,v)=>typeof v==='number'?round(v):v)+'\n',{flag:'wx'})
}
houses();hills();quay();life();paths()
out('尺度',body)
out('安家',plan)
out('舟行',boats.map(b=>({...b,...body[b.type]})))
out('天候',weather)
out('机位',itinerary.map(([name,area,note,eye,target,fov])=>({name,area,note,eye,target,fov})))
out('屋址',homes.map(({half,...h})=>({...h,...rooms.find(r=>r.id===h.id)})))
out('巷道与檐下',{decks,walls,shelters})
const course=Array.from({length:441},(_,j)=>j-220)
out('河岸',{江:course.map(x=>[x,bank(x),south(x)]),雪水河:course.filter(z=>z<=0).map(z=>[snow(z),z]),溪:course.filter(d=>d>=0&&d<=81).map(d=>[creek(d),-d])})
out('高程',{x0:-220,z0:-225,step:1,rows:Array.from({length:376},(_,j)=>course.map(x=>ground(x,j-225)))})
for(const f of moving)f(0)
scene.updateMatrixWorld()
const residents=cats.map((c,index)=>({index,coat:c.coat,position:c.root.getWorldPosition(new T.Vector3()).toArray(),asleep:c.asleep,active:[]}))
weather.forEach((w,i)=>{
 for(let visit=0;visit<2;visit++){
  for(const fn of season)fn(i,visit)
  cats.forEach((c,j)=>{if(c.root.visible)residents[j].active.push(w.id+'/'+visit)})
 }
})
out('居民位',residents)
console.log(homes.length,'处屋址',cats.length,'个姿态位')
