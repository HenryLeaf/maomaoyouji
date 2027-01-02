// The diagram is a projection of the live town. Numbers in the route list
// are the same one-based numbers printed in 风物录. No second town layout.
import {river,routes,sites,planX as x,planZ as z,scale} from './atlas.js'
import {alleys} from './lots.js'
import {afloat} from './river.js'
export const tours=[
 ['过山口与冻湖',[64,65,66,67,68,69,70,71]],
 ['雪雾弯路',[61,62,63]],
 ['落脚的地方',[55,56,57,58,59,60]],
 ['江的另一岸',[47,48]],
 ['翻山看湖',[49,50,51]],
 ['上游初雪',[52,53,54]],
 ['越过松背',[35,36,37,38,39]],
 ['上街和南坡',[40,41,42,43]],
 ['从北埠回来',[44,45,46]],
 ['借窗望山',[25,26,3,4,24]],
 ['船棚里外',[5,27,28,32,33,34]],
 ['随红篷绕城',[29,30,31]],
 ['从井到北坡',[6,21,7,8,15]],
 ['近邻之间',[10,18,11,16,23]],
 ['在南坡晒暖',[9,22,17,19,20]],
 ['往城外走',[12,13,14,1,2]]
]
const compass='M0 -19L10 8L0 3L-10 8Z'
const marks=[
 // site, label, destination, offset
 [1,'西窗',25,-83,-23],[2,'井边',6,-47,36],[3,'灶前街',10,-16,-46],
 [4,'冬市',3,-23,55],[5,'半年巷',11,132,10],[6,'船棚',27,-112,28],
 [7,'盏子铺',8,80,-94],[8,'北坡',7,-75,-88],[9,'东头木楼',12,74,-64],[0,'向阳坡',9,18,-11]
]
const ns='http://www.w3.org/2000/svg'
function svg(parent,tag,props,text){
 const n=document.createElementNS(ns,tag)
 for(const [k,v] of Object.entries(props))n.setAttribute(k,v)
 if(text)n.textContent=text
 parent.append(n)
 return n
}
export function streetPlan(bend,views,go){
 const el=id=>document.getElementById(id),paper=el('chart'),panel=el('plan')
 const flip=el('scalePlan')
 const visit=n=>{panel.close();go(n-1)}
 let craft,focus
 let shore
 function drawWater(X,Z){
  if(!shore){
   const c=document.createElement('canvas')
   c.width=1080;c.height=1110
   const g=c.getContext('2d')
   g.fillStyle='#80aeb4'
   for(let i=0;i<c.width;i++)for(let j=0;j<c.height;j++){
    if(bend.basin.shore(i*2-1370,j*2-1200)<0)g.fillRect(i,j,1,1)
   }
   shore=c.toDataURL()
  }
  svg(paper,'image',{href:shore,x:X(-1370),y:Z(-1200),width:X(790)-X(-1370),height:Z(1020)-Z(-1200)})
 }
 function draw(wide,region=false){
  const height=wide?900:680
  const X=region?u=>720+u*.39:wide?u=>808+u*.748:x,Z=region?v=>492+v*.39:wide?v=>450+v*.748:z
  const locator=el('locator')
  for(const layer of [paper,locator]){
   layer.replaceChildren()
   layer.setAttribute('viewBox','0 0 1200 '+height)
  }
  el('drawing').querySelectorAll('.spot').forEach(n=>n.remove())
  paper.setAttribute('aria-label',wide?'江弯老城以西，越过松背到上街和西坡市':'老城街巷，南面有船棚，北面有盏子铺')
  flip.textContent=region?'看全城':wide?'看老城':'看城外'
  flip.onclick=()=>draw(!wide||region,!wide)
  const pointer=svg(locator,'g',{fill:'#b13a18',stroke:'#fff6d1','stroke-width':3})
  svg(pointer,'path',{d:compass,transform:'scale(1.57)'})
  const path=(d,w,c)=>svg(paper,'path',{d,stroke:c,'stroke-width':w,fill:'none'})
  if(wide){
   const {roads,blocks,docks}=bend.westTown
   const line=p=>'M'+p.map(([u,v])=>[X(u).toFixed(1),Z(v).toFixed(1)].join(',')).join('L')
   drawWater(X,Z)
   const half=region?.195:.374
   const boxes=(list,color)=>{
    let d=''
    for(const h of list){
     const a=Math.cos(h.a)*h.w*half,b=-Math.sin(h.a)*h.w*half
     const c=Math.sin(h.a)*h.d*half,e=Math.cos(h.a)*h.d*half
     const v=p=>p.map(q=>q.toFixed(1)).join(',')
     d+='M'+v([X(h.x)-a-c,Z(h.z)-b-e])+'l'+v([2*a,2*b])+' '+v([2*c,2*e])+' '+v([-2*a,-2*b])+'Z'
    }
    svg(paper,'path',{d,fill:color})
   }
   for(const {w,points} of roads)path(line(points),w*.76,w>=3?'#b58e65':'#d2b894')
   for(const {points,w} of bend.westTown.far.roads)path(line(points),w,'#b58e65')
   boxes([{x:-134,z:-239,a:0,w:23,d:8.2},{x:-92,z:-242,a:0,w:14,d:8.2}],'#713b29')
   boxes(bend.westTown.far.blocks,'#965d3d')
   boxes(bend.blocks,'#764832')
   boxes(blocks.filter(h=>h.levels===1),'#c5a382')
   boxes(blocks.filter(h=>h.levels>1),'#98705b')
   boxes(docks,'#874127')
   svg(paper,'text',{x:1110,y:62,fill:'#314a5c','font-size':27},'北')
   svg(paper,'path',{d:compass,fill:'#314a5c',transform:'translate(1123,96) scale(1.6)'})
   svg(paper,'text',{x:819,y:749,fill:'#486d78','font-size':31,'letter-spacing':10},'寒爪江')
   craft=svg(paper,'g',{fill:'#9b381e',stroke:'#fff4ce','stroke-width':3})
   svg(craft,'circle',{r:11})
   for(const [a,b,t,u,v,n] of region?[
    [-965,-534,'山口下',214,211,65],[157,-945,'采冰处',824,68,69],
    [65,-834,'山后湖水',555,111,49],[218,-664,'木屋',959,200,50],
    [-112,-214,'对岸',861,366,48],[-460,10,'猫冬城',374,438,35],
    [-1050,876,'寒江上游',508,799,52]
   ]:[
     [-112,-220,'隔江小城',821,176,57],
     [-36,0,'江弯老城',951,450,2],[-419,35,'松背',693,584,37],
     [-486,-30,'上街',652,301,40],[-875,-62,'西坡市',142,402,46],
     [-634,-289,'北埠',255,153,44],[-716,226,'南坡',199,624,38],
     [docks[1].x,docks[1].z,'河头船棚',498,798,43]]){
    path('M'+X(a)+' '+Z(b)+'L'+u+' '+v,2.6,'#624a3c')
    svg(paper,'circle',{cx:X(a),cy:Z(b),r:6,fill:'#6b321d'})
    const btn=document.createElement('button')
    btn.type='button';btn.className='spot';btn.textContent=t
    btn.style.left=u/12+'%';btn.style.top=v/9+'%';btn.onclick=()=>visit(n)
    el('drawing').append(btn)
   }
  }else{
   drawWater(X,Z)
   path(river,1.4,'#d9ece3').setAttribute('stroke-dasharray','9 8')
   for(const a of alleys)path(a,2,'#beac97')
   for(const a of routes){path(a,6,'#bca58b');path(a,3,'#f9ebcd')}
   for(const h of bend.blocks){
    const c=x(h.x),d=z(h.z),w=h.w/scale,l=h.d/scale
    svg(paper,'rect',{x:c-w/2,y:d-l/2,width:w,height:l,fill:h.n>1?'#845a42':'#ae8669',
     transform:'rotate('+(-h.a*180/Math.PI)+' '+c+' '+d+')'})
   }
   svg(paper,'text',{x:36,y:84,fill:'#314a5c','font-size':26},'北')
   svg(paper,'path',{d:compass,fill:'#314a5c',transform:'translate(49,115) scale(1.6)'})
   svg(paper,'text',{x:778,y:623,fill:'#fdf2d7','font-size':28,'letter-spacing':12},'寒爪江')
   craft=svg(paper,'g',{fill:'#9b381e',stroke:'#fff4ce','stroke-width':3})
   svg(craft,'path',{d:'M0 -24 Q21 0 0 24 Q-21 0 0 -24Z'})
   for(const [site,label,n,dx,dz] of marks){
    const [,u,v]=sites[site],px=u+dx,pz=v+dz
    path('M'+u+' '+v+' L'+px+' '+pz,2,'#624a3c')
    svg(paper,'circle',{cx:u,cy:v,r:5,fill:'#573823'})
    const b=document.createElement('button')
    b.type='button';b.className='spot';b.textContent=label
    b.style.left=px/12+'%';b.style.top=pz/6.8+'%';b.onclick=()=>visit(n)
    el('drawing').append(b)
   }
  }
  const {eye,aim,season,station}=focus
  const a=Math.atan2(aim.x-eye.x,eye.z-aim.z)*180/Math.PI
  const u=X(eye.x),v=Z(eye.z)
  const on=u>0&&u<1200&&v>0&&v<height
  pointer.setAttribute('visibility',on?'visible':'hidden')
  pointer.setAttribute('transform','translate('+u+' '+v+') rotate('+a+')')
  const b=bend.stops[station]
  craft.setAttribute('visibility',afloat(season)?'visible':'hidden')
  craft.setAttribute('transform','translate('+X(b.x)+' '+Z(b.z)+') rotate('+(-b.yaw*180/Math.PI)+')')
  el('you').textContent=(on?'朱箭为眼位':'眼位在图外')+(afloat(season)?'　红篷在江上':'')+'　·　上北下南'
 }
 const rows=el('trips'),buttons=[]
 for(const [title,list] of tours){
  const group=document.createElement('div')
  const name=document.createElement('strong')
  name.textContent=title;group.append(name);rows.append(group)
  for(const n of list){
   const b=document.createElement('button');b.type='button'
   b.textContent=String(n).padStart(2,'0')+' '+views[n-1][0]
   b.onclick=()=>visit(n)
   group.append(b);buttons.push([b,n])
  }
 }
 el('closePlan').onclick=()=>panel.close()
 panel.addEventListener('click',e=>{if(e.target===panel)panel.close()})
 panel.addEventListener('keydown',e=>e.stopPropagation())
 return (index,eye,aim,season,station)=>{
  focus={eye,aim,season,station}
  draw(index>=34||eye.x< -330||Math.abs(eye.z)>580,index>=63||index>=48&&index<54||Math.abs(eye.z)>580)
  for(const [b,n] of buttons)b.classList.toggle('on',index+1===n)
  panel.showModal();panel.scrollTop=0
 }
}
