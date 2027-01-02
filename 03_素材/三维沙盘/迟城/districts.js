// 只用轮廓核算面积。水岸、路和人家分别生成，城边没有一圈围墙。
import {ground,poolEdge,shore,PI,sin,cos,hypot,abs,smooth,min,max} from './atlas.js'
export const district={cx:198,cz:-195,rx:402,area:329044.4556872,homes:1862}
const {cx,cz,rx}=district
const ripples=[[3,.081,.4],[4,.058,-1.25],[7,.049,.9],[13,.024,.7]]
const wave=a=>ripples.reduce((r,[n,w,p])=>r+w*sin(n*a+p),1)
const rz=district.area/(PI*rx*(1+ripples.reduce((s,[,w])=>s+w*w/2,0)))
export function boundary(a){return [cx+rx*cos(a)*wave(a),cz+rz*sin(a)*wave(a)]}
export function radius(x,z){
 const u=(x-cx)/rx,v=(z-cz)/rz
 return hypot(u,v)/wave(Math.atan2(v,u))
}

// 四乡来路。相邻的折点共用一处路口。顺着水头转，东街穿过长院之间。
const spines=[
 [[1.5,-28],[6,-53],[43,-74],[109,-76],[155,-106],[177,-168],[201,-219],[220,-268],[198,-334],[165,-393],[158,-462],[119,-562],[146,-727]],
 [[49,-9],[98,-17],[149,-51],[222,-49],[313,-83],[379,-72],[451,-93],[542,-65],[607,-87],[723,-91],[890,-133]],
 [[-455,-329],[-327,-352],[-218,-324],[-128,-309],[-55,-285],[22,-294],[108,-284],[144,-238],[201,-219],[250,-193],[313,-209],[388,-237],[437,-284],[505,-292],[599,-257],[745,-334]],
 [[-128,-309],[-108,-253],[-119,-178],[-80,-135],[-27,-143],[51,-164],[70,-220],[108,-284],[109,-363],[41,-412],[-44,-429],[-117,-499],[-282,-540]],
 [[222,-49],[236,-127],[250,-193],[300,-254],[315,-322],[294,-407],[302,-499],[349,-625]],
 [[379,-72],[385.46,-115],[385.55,-156],[382,-201],[388,-237],[368,-317],[399,-396],[382,-497],[443,-604]],
 [[-55,-285],[-41,-347],[24,-369],[109,-363],[198,-334],[250,-347],[315,-322],[368,-317],[437,-284],[464,-221],[438,-150],[451,-93],[417,-33],[481,26],[565,51],[736,23]],
 [[-80,-135],[-70,-202],[2,-244],[70,-220],[94,-191]],
 [[43,-74],[69,-46],[98,-17],[153,15],[211,10],[222,-49]],
 [[155,-106],[236,-127],[287,-147],[385.55,-156],[438,-150]],
 [[313,-83],[287,-147],[313,-209],[300,-254],[220,-268],[144,-238]],
 [[542,-65],[471,-106],[438,-150]],
 [[1.5,-28],[-7,-52],[6,-53]],
 [[49,9],[99,18],[153,15]],
 [[51,-164],[9,-197],[2,-244],[22,-294],[24,-369]],
 [[165,-393],[242,-411],[294,-407],[399,-396]],
 [[505,-292],[517,-230],[571,-239],[599,-257]]
]
function spline(points){
 const out=[]
 for(let i=1;i<points.length;i++){
  const a=points[i-2]||points[0],b=points[i-1],c=points[i],d=points[i+1]||c
  const n=Math.ceil(hypot(c[0]-b[0],c[1]-b[1])/1.55)
  for(let k=0;k<n;k++){
   const t=k/n
   out.push(b.map((v,j)=>v+t*.5*((c[j]-a[j])+t*((2*a[j]-5*v+4*c[j]-d[j])+t*(3*(v-c[j])+d[j]-a[j])))))
  }
 }
 return [...out,points.at(-1)]
}
export function separated(a,b,gap=1.04){
 const x=a.x-b.x,z=a.z-b.z
 if(abs(x)>30||abs(z)>30)return true
 for(const angle of [a.angle,b.angle])for(const t of [angle,angle+PI/2]){
  const half=p=>.5*(abs(cos(t-p.angle))*p.w+abs(sin(t-p.angle))*p.d)
  if(abs(x*cos(t)-z*sin(t))>half(a)+half(b)+gap)return true
 }
 return false
}
const oldQuarter=(x,z)=>x>-25&&x<57&&z> -35&&z<96
// 在本地坐标的四角、边中和中心取样。沿泽坡面太陡时，把宅基让给树。
export function heights({x,z,angle,w,d}){
 const c=cos(angle),s=sin(angle),elev=[]
 for(const u of [-w/2,0,w/2])for(const v of [-d/2,0,d/2]){
  elev.push(ground(x+u*c+v*s,z-u*s+v*c))
 }
 return {low:min(...elev),high:max(...elev),front:elev[5]}
}
export function layout(original){
 let seed=73983
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const roads=[],courts=[],yards=[],homes=[],villages=[],empty=[],lanes=[]
 const byCell=new Map(),cell=(x,z)=>Math.floor(x/15)+':'+Math.floor(z/15)
 function remember(o,r){
  for(let x=o.x-r;x<o.x+r+15;x+=15)for(let z=o.z-r;z<o.z+r+15;z+=15){
   const k=cell(x,z)
   if(!byCell.has(k))byCell.set(k,[])
   byCell.get(k).push(o)
  }
 }
 const clear=(plot,gap=1.04)=>!(byCell.get(cell(plot.x,plot.z))||[]).some(p=>!separated(plot,p,p.road?.22:gap))
 function road(points,width,side=false){
  const line=spline(points)
  let part=[]
  function flush(){
   if(part.length>4){
    roads.push({points:part,width,side})
    for(const [x,z] of part)remember({x,z,angle:0,w:width+.55,d:width+.55,road:true},23)
   }
   part=[]
  }
  for(const [x,z] of line){
   if(poolEdge(x,z)<4||shore(x)-z<6){flush();continue}
   part.push([x,z])
  }
  flush()
 }
 spines.forEach((p,i)=>road(p,i<=2?4.1:i<7?3.2:2.2))
 // 半途岔出去的小街，有些顺着岗走，有些到水边便止住。
 for(const {points} of roads){
  for(let i=14;i<points.length-5;i+=Math.floor(20+rand()*32)){
   const [x,z]=points[i]
   if(radius(x,z)>1.09||oldQuarter(x,z))continue
   const dir=Math.atan2(points[i+3][1]-z,points[i+3][0]-x)+PI*.5+(rand()-.5)*.52
   for(const s of [-1,1]){
    if(rand()<.28)continue
    let u=x,v=z,a=dir,curve=[[u,v]]
    const n=2+Math.floor(rand()*4)
    for(let j=0;j<n;j++){
     a+=rand()*.78-.39
     u+=s*cos(a)*22;v+=s*sin(a)*22
     if(oldQuarter(u,v)||poolEdge(u,v)<4||radius(u,v)>1.09)break
     curve.push([u,v])
    }
    if(curve.length>1)lanes.push(curve)
   }
  }
 }
 lanes.forEach(c=>road(c,1.22+rand()*.95,true))
 const lawn=(x,z)=>hypot((x-263)/29,(z+245)/17)<1||hypot((x-18)/25,(z+176)/14)<1
 const dry=(x,z)=>poolEdge(x,z)>7&&shore(x)-z>11&&!oldQuarter(x,z)
 // 几组深院各自落在一个街坊里，与市井留一段距离。
 for(const [u,v] of [[264,-229],[121,-331],[435,-254],[-47,-248],[307,-376],[149,-35],[454,-125]]){
  for(let j=0;j<1530;j++){
   const t=j*2.4,r=3.3*Math.sqrt(j),x=u+r*cos(t),z=v+r*sin(t)
   const site={x,z,y:ground(x,z),angle:(rand()-.5)*.85,w:28,d:24,tall:yards.length<2}
   if(radius(x,z)>.89||poolEdge(x,z)<30||lawn(x,z)||!clear(site))continue
   const {low,high,front}=heights(site)
   site.y=high-.18
   site.depth=high-low+.35
   site.steps=Math.max(2,Math.ceil((high+.07-front)/.035))
   yards.push(site);remember(site,29);break
  }
 }
 const inside=[],rural=[]
 // 先定屋前的街，再放背街的侧屋。合院的两翼可以不同朝向。
 for(const {points:p,width,side} of roads){
  let bias=rand(),dist=8
  for(let i=1;i<p.length-1;i++){
   const [u,v]=p[i]
   dist+=hypot(u-p[i-1][0],v-p[i-1][1])
   if(dist<4.3)continue
   dist=0
   if(rand()<.12)bias=rand()
   const ang=-Math.atan2(p[i+1][1]-p[i-1][1],p[i+1][0]-p[i-1][0])
   for(const s of [-1,1])for(const row of [0,1,2]){
    const d=3.06+rand()*1.59,w=3.32+rand()*3.43
    const shade=side?1.05*(1+cos(u*.095+v*.071)):.24
    const offset=(width+d)*.5+1.28+shade+rand()*1.58+row*(7.7+rand()*1.8)
    const x=u+s*sin(ang)*offset,z=v+s*cos(ang)*offset
    if(!dry(x,z)||lawn(x,z))continue
    const r=radius(x,z),outside=r>=1
    if(outside&&(side||r<1.03||r>1.58||row>1||bias<.48))continue
    const busy=max(0,1-hypot((x-208)/252,(z+199)/172))
    const angle=ang+(s>0?PI:0)+(row&&rand()<.35?PI/2:0)+(rand()-.5)*(side?.52:.24)
    const score=rand()*.59+bias*.4+row*.193+(side?.125:0)+smooth((r-.69)/.31)*.42-busy*.29
    const n=outside?1:1+Math.floor((1.75+busy*2.05)*rand()**1.3)
    const plot={x,z,w,d,angle,n,score,side,row}
    const {high,front,low}=heights(plot)
    plot.score+=.62*(high-front)+.38*(high-low)
    ;(outside?rural:inside).push(plot)
   }
  }
 }
 for(const [sites,list,limit] of [[inside,homes,district.homes-original],[rural,villages,63]]){
  sites.sort((a,b)=>a.score-b.score)
  for(const site of sites){
   if(!clear(site))continue
   if(list.length===limit){if(rand()<.41)empty.push(site);continue}
   const {low,high}=heights(site)
   if(high-low>.38)continue
   site.y=high-.16*(high-low)
   list.push(site);remember(site,14)
  }
 }
 if(homes.length+original!==district.homes)throw Error('可用地块不足 '+homes.length)
 // 少数连荫的老榆，一些高大的独树，余处让出草地。
 function root(x,z,h){
  const hole={x,z,w:1.2,d:1.2,angle:0}
  if(!dry(x,z)||lawn(x,z)||!clear(hole,.53))return
  courts.push([x,z,h]);remember({...hole,w:4,d:4},7)
 }
 for(const p of empty){
  if(rand()<.68)root(p.x,p.z,5+rand()**1.5*12)
 }
 for(const [x,z] of [[-57,-300],[246,-216],[361,-100],[10,-233],[163,-349],[463,-168],[76,-64],[302,-380],[94,-480],[-272,-314],[645,-84]]){
  for(let j=0;j<61;j++)root(x+rand()*86-43,z+rand()*61-30,8+rand()*10)
 }
 return {homes,roads,courts,yards,villages}
}
