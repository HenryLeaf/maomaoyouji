// 三个老街心的木作放样与室内局部坐标，非全图。实际地形与通行见 waterways.js。
import {windowRun} from '../共同营造/借步.js'
export const sill=windowRun({rise:.349,run:.68,depth:.69,inset:.145})
const {abs,min,max,sin,cos,PI,hypot}=Math
export const bank=.55, spans=[18,34,50,66]
export const river=x=>-24+5*sin(x/27)
export const creek=z=>54+7*sin((z-18)*PI/16)**2
export const ponds=[[32,40,12.4,30],[7,50,9,22],[31,80,16,7],[82,65,10,20],[76,11,7,8]]
const oval=(x,z,a,b,w,d)=>(hypot((x-a)/w,(z-b)/d)-1)*min(w,d)
export function shore(x,z){
 const main=abs(z-river(x))-14
 const arm=max(abs(x-creek(z))-2.45,-z-19)
 const inlet=hypot(x+32,max(0,z-9.2,-z-22))-2.8
 let d=min(main,arm,inlet)
 for(const p of ponds)d=min(d,oval(x,z,...p))
 return d
}
export function height(x,z){
 const d=shore(x,z)
 const roll=max(0,abs(x)-108,abs(z)-89)
 return min(bank,max(-1.7,d*.69)) + min(1,max(0,d)/7)*roll*(.06+.026*sin(x*.087)+.021*cos(z*.15))
}
export function deck(x,z){
 for(const a of spans)if(abs(a-z)<=.65&&abs(x-54)<=5+1e-8)return bank+.03+.84*(1-((x-54)/5)**2)
 if(abs(x)<.91&&abs(z+24)<=17+1e-8)return bank+.03+2.5*(1-((z+24)/17)**2)
 if(abs(x+32)<=4.5+1e-8&&abs(z+4)<.7)return bank+.03+.85*(1-((x+32)/4.5)**2)
 if(abs(x+32)<=4.5+1e-8&&abs(z-6)<.7)return bank+.03+.85*(1-((x+32)/4.5)**2)
}
export const blocks=[]
export const landings=[[-40,-14,4.1,-1],[-24,-12.6,5.1,-1],[-12,-11,4,-1],[24,-36.56,5.3,1]]
export function surface(x,z){
 const path=deck(x,z)
 if(path!==undefined)return path
 for(const [a,b,len,sign] of landings){
  const along=(z-b)*sign
  if(abs(x-a)<.82&&along>=-.1&&along<len-.08)return .565
 }
 if(shore(x,z)<.84)return NaN
 // 树下摊前一条长凳，尽头有一小段上凳坡。避开大猫和小猫。
 if(abs(x+26.534)<.195&&z>=-7.62&&z<=-5.94)return bank+.233*min(1,(-5.94-z)/.47,(z+7.62)/.47)
 if(x>-27.65&&x< -26.74&&z> -7.65&&z< -4.96)return NaN
 if(Math.abs(x+25.12)<.3&&Math.abs(z+5.84)<.65)return NaN
 for(const b of blocks){
  if(abs(x-b.x)>b.w+.45||abs(z-b.z)>b.d+.45)continue
  if(b.room){
   const c=Math.cos(b.room.angle),s=Math.sin(b.room.angle)
   const u=(x-b.x)*c-(z-b.z)*s,v=(x-b.x)*s+(z-b.z)*c,q=v-b.f
   if(abs(u)<.23&&v>=-b.f-.46&&v< -b.f+.24)return bank+.135*min(1,(v+b.f+.46)/.46)
   if(abs(u)<b.half-.17&&v>=-b.f+.17&&q<0){
    if(q>-.68&&(u<-.185||u>.35)||v< -b.f+.49&&u>b.half-.5)return NaN
    return bank+.135+sill.sample(q)
   }
  }else if(b.studio){
   const u=b.east?z-b.z:x-b.x,v=(b.east?x-b.x:z-b.z)+b.f
   if(abs(u)<.243&&v>=-.46&&v<.26)return bank+.135*min(1,(v+.46)/.46)
   if(abs(u)<b.half-.18&&v>=.14){
    const q=v-2*b.f
    if(q>-.66&&abs(u)<.205||!b.east&&q>-.55&&u>.16&&u<.57)return NaN
    return bank+.135+sill.sample(q)
   }
  }
  if(abs(x-b.x)<b.w&&abs(z-b.z)<b.d)return NaN
 }
 if(z>-12.55&&z<-11.45&&x>=-61&&x<=-45)return bank+.1*min(1,(x+61)*4,(-45-x)*4,(.55-abs(z+12))*6)
 return height(x,z)
}
export function passable(sample,x,z,X,Z){
 let y=sample(x,z)
 for(let i=1;i<=8;i++){
  const next=sample(x+(X-x)*i/8,z+(Z-z)*i/8)
  if(!(abs(y-next)<.078))return false
  y=next
 }
 return true
}
export function random(seed){
 return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}

// The boat follows water. Its friend on foot has to go back along the bridge first.
export function farewell(z,sign){
 const along=sign>0?z-spans[0]:spans.at(-1)-z
 const i=min(3,max(0,Math.floor(along/16)))
 const here=spans[sign>0?i:3-i]-.21
 const s=i===3?0:max(0,min(1,(along-16*i-1.1)/12.6))*24.3
 const x=46+max(0,4.15-s,s-20.15),Z=here+sign*max(0,min(16,s-4.15))
 return {x,z:Z,y:deck(x,Z)??bank+.017,distance:s,running:s>0&&s<24.3,
  angle:s<=4.15?PI:s<20.15?-sign*PI/2:0}
}
