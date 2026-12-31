import {Vector3} from 'three'
import {frames,number} from './frames.js'

// The quay is only a few metres wide. Keep the dots on the actual models,
// separating the clickable names in screen space as the map turns.
export function layoutPins(points,width,top,bottom,buttonWidth,buttonHeight){
 const visible=points.filter(p=>p.x>=0&&p.x<=width&&p.y>=0&&p.inView)
 visible.sort((a,b)=>a.x-b.x||a.id-b.id)
 const margin=Math.min(28,width*.03),half=buttonWidth/2
 const offset=Math.min(width/2-margin-half,half+(bottom-top)*.39)
 const split=Math.floor(visible.length/2)
 const result=[]
 for(const side of [-1,1]){
  const rows=side<0?visible.slice(0,split):visible.slice(split)
  rows.sort((a,b)=>a.y-b.y||a.id-b.id)
  const gap=Math.min(Math.max(buttonHeight+10,(bottom-top)*.16),(bottom-top-buttonHeight)/Math.max(1,rows.length-1))
  // First separate adjacent pins around their midpoint, then fit the column
  // between the top tools and the bottom picker without reversing its order.
  const groups=[]
  for(let i=0;i<rows.length;i++){
   groups.push({start:i,count:1,base:rows[i].y-i*gap})
   while(groups.length>1 && groups.at(-1).base<groups.at(-2).base){
    const b=groups.pop(),a=groups.at(-1)
    a.base=(a.base*a.count+b.base*b.count)/(a.count+b.count)
    a.count+=b.count
   }
  }
  const low=top+buttonHeight/2,high=bottom-buttonHeight/2-gap*(rows.length-1)
  for(const {start,count,base} of groups)for(let j=start;j<start+count;j++){
   const left=width/2+side*offset
   const center=Math.max(low,Math.min(base,high))+j*gap
   result.push({...rows[j],left,center,edge:left-side*half})
  }
 }
 return result
}

export function scenicMap(container,svg,subjects,open){
 let active=[]
 const pins=frames.map(({site,name,night},id)=>{
  const button=document.createElement('button')
  button.type='button'
  button.className='scenePin'
  button.innerHTML='<b>'+number(id)+'</b>'+name
  button.title=name+(night?' · 月夜':' · 白昼')
  button.onclick=()=>open(id)
  const light=on=>svg.querySelector('[data-pin="'+id+'"]')?.classList.toggle('lit',on||button.hasAttribute('aria-current'))
  button.onmouseenter=button.onfocus=()=>light(true)
  button.onmouseleave=button.onblur=()=>light(false)
  container.append(button)
  return {button,actor:subjects[site],point:new Vector3()}
 })
 return {
  pick(x,y){
   let nearest,distance=10
   for(const point of active){
    const d=Math.hypot(x-point.x,y-point.y)
    if(d<distance){distance=d;nearest=point}
   }
   if(nearest)open(nearest.id)
   return !!nearest
  },
  select(id){
   pins.forEach(({button},i)=>{
    if(i===id)button.setAttribute('aria-current','location')
    else button.removeAttribute('aria-current')
   })
  },
  draw(camera){
   const points=pins.map(({actor,point},id)=>{
    actor.getWorldPosition(point)
    point.y+=.2
    point.project(camera)
    return {id,x:(1+point.x)*innerWidth/2,y:(1-point.y)*innerHeight/2,inView:Math.abs(point.y)<=1&&Math.abs(point.z)<=1}
   })
   const top=document.querySelector('section').getBoundingClientRect().bottom+12
   const bottom=document.getElementById('dock').getBoundingClientRect().top-12
   const style=getComputedStyle(container)
   const w=parseFloat(style.getPropertyValue('--pw')),h=parseFloat(style.getPropertyValue('--ph'))
   active=layoutPins(points,innerWidth,top,bottom,w,h)
   const items=new Map(active.map(p=>[p.id,p]))
   let lines=''
   pins.forEach(({button},id)=>{
    const p=items.get(id)
    button.hidden=!p
    if(!p)return
    const {x,y,left,edge,center}=p
    button.style.left=left+'px'
    button.style.top=center+'px'
    const bend=x+(edge-x)*.72
    const lit=button.matches(':hover,:focus,[aria-current]')
    lines+='<g data-pin="'+id+'" class="'+(lit?'lit':'')+'"><path d="M'+x+' '+y+' L'+bend+' '+center+' H'+edge+'"/><circle cx="'+x+'" cy="'+y+'" r="4"/></g>'
   })
   svg.innerHTML=lines
  }
 }
}
