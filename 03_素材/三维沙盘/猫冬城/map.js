// The diagram is a projection of the live town. Numbers in the route list
// are the same one-based numbers printed in 风物录. No second town layout.
import {river,routes,sites,planX as x,planZ as z,scale} from './atlas.js'
import {alleys} from './lots.js'
import {afloat} from './river.js'
export const tours=[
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
 const visit=n=>{panel.close();go(n-1)}
 const path=(d,w,c)=>svg(paper,'path',{d,stroke:c,'stroke-width':w,fill:'none'})
 path(river,102,'#b8b09d');path(river,96,'#acc8ca')
 path(river,82,'#649599');path(river,78,'#80aeb4')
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
 const craft=svg(paper,'g',{fill:'#9b381e',stroke:'#fff4ce','stroke-width':3})
 svg(craft,'path',{d:'M0 -24 Q21 0 0 24 Q-21 0 0 -24Z'})
 const pointer=svg(el('locator'),'g',{fill:'#b13a18',stroke:'#fff6d1','stroke-width':3})
 svg(pointer,'path',{d:compass,transform:'scale(1.57)'})
 for(const [site,label,n,dx,dz] of marks){
  const [,u,v]=sites[site],px=u+dx,pz=v+dz
  path('M'+u+' '+v+' L'+px+' '+pz,2,'#624a3c')
  svg(paper,'circle',{cx:u,cy:v,r:5,fill:'#573823'})
  const b=document.createElement('button')
  b.type='button';b.className='spot';b.textContent=label
  b.style.left=px/12+'%';b.style.top=pz/6.8+'%';b.onclick=()=>visit(n)
  el('drawing').append(b)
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
  const a=Math.atan2(aim.x-eye.x,eye.z-aim.z)*180/Math.PI
  const u=x(eye.x),v=z(eye.z)
  const on=u>0&&u<1200&&v>0&&v<680
  pointer.setAttribute('visibility',on?'visible':'hidden')
  pointer.setAttribute('transform','translate('+u+' '+v+') rotate('+a+')')
  const b=bend.stops[station]
  craft.setAttribute('visibility',afloat(season)?'visible':'hidden')
  craft.setAttribute('transform','translate('+x(b.x)+' '+z(b.z)+') rotate('+(-b.yaw*180/Math.PI)+')')
  el('you').textContent=(on?'朱箭为眼位':'眼位在图外')+(afloat(season)?'　红篷在江上':'')+'　·　上北下南'
  for(const [b,n] of buttons)b.classList.toggle('on',index+1===n)
  panel.showModal();panel.scrollTop=0
 }
}
