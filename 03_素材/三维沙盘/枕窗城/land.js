// 米制局部坐标。东 +X，南 +Z，江面 Y=0。沿江两翼与河口各随本岸转折。
const {sin,cos,abs,min,max,exp}=Math
export const clamp=x=>min(1,max(0,x))
export function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296}
export const bank=x=>27*bell((x+167)/18)*clamp((-x-104)/28)-9*bell((x+110)/27)*clamp((-x-47)/45)+clamp((abs(x)-18)/40)*(8*sin(x*.054)+11*cos(x*.043)-3)
export const snow=z=>141+10*sin(z*.047)
export const creek=d=>21+3*sin(d*.124)+d*.047
// 山嘴在航路以外。对岸冲积湾和两处低阶地。
const bell=t=>exp(-t*t)
export const south=x=>101+8*cos(x*.04)+6*sin(x*.076)+clamp((abs(x)-16)/50)*(14*bell((x+76)/43)-26*bell((x+180)/30)-18*bell((x-95)/22))
export const ridge=x=>90+cos(x*.047)*12+sin(x*.028)*6
export const delta=(x,z)=>1.24*(1-((x-153)/36)**2-((z-33+.2*(x-153))/12)**2)
export function raw(x,z){
 const d=bank(x)-z,q=max(0,d-10),r=ridge(x),f=min(q,max(0,2*r-10-d))
 const shade=clamp((abs(x)-15)/16)
 const slope=.316+.039*cos(.064*x)+.021*sin(.083*x+.035*d)
 const y=1.1+.014*shade*d+f*slope+.183*sin(f*.58)*clamp(f/5)+shade*min(1,d/12)*(.91+.91*sin(x*.196+.083*d))
 // West of the creek, harder rock forms a high shoulder. Behind it a second
 // inhabited trough rises slowly to the forest. Leave the central lane unchanged.
 const west=clamp((-x-39)/43)*clamp((x+212)/38)
 const spine=west*(.282+.035*cos(x*.075))*min(d*.93,65)*clamp((167-d)/68)
 const trough=clamp((d-115)/45)*(3+2*cos(x*.056)+.074*max(0,d-172))
 const rock=clamp((-x-43)/32)*clamp(d/22)*clamp((175-d)/52)*
  (7*bell((x+159+.24*d)/13)-5*bell((x+118-.15*d)/10)+1.65*sin(x*.14+d*.031))
 return rock+spine+trough+min(y,1.1+max(0,d-10)*.29+max(0,abs(x)-14)*.89)
}
export function ground(x,z){
 const d=bank(x)-z,side=abs(x-snow(z))-17,ds=z-south(x)
 const hill=(2+sin(.074*x+.05*z)+.49*cos(z*.092-x*.052))
 const terrace=clamp((17-abs(x))/2)
 let cut=0
 for(const a of [26,36,44]){
  cut+=clamp((4-Math.abs(d-a))/2)*(raw(x,-a)-raw(x,z))*terrace
 }
 const valley=clamp((2.3-abs(x-creek(-z)))/1.25)*clamp(d/2)*clamp((86-d)/8)
 const north=min(raw(x,z)+cut-valley*.53+max(0,d-202)*hill*.18,d*.91+.04,side*.5)
 const far=ds<0?ds*.38:ds*(.11+hill*.082)*(1-.42*clamp((abs(x)-28)/24)*clamp((29-ds)/8))
 return max(-3,far,min(north+(x>snow(z)?max(0,side)*.115:0),side*.49),delta(x,z))
}
// 坡上的横巷和屋基共用一条起伏的线。越过山脊前，取屋前高差较小的那一面。
export function contour(x,row){
 return bank(x)-5.45*row-5.98-sin(x*.06+row*.1)*1.55-.44
  -(row>21?2.7*sin(x*.107+row*.21)+1.25*sin(x*.18-row*.19):0)
}
import {bed,settleInOrder,outlook} from '../共同营造/资产库/依院成村.mjs'
import rooms from './资产/住窗.json' with {type:'json'}
export const phases=['江湾','渡口与老街','向阳坡','岭北与对岸','旧巷添屋']
export const grove=(x,z)=>((x-82)/13)**2+((z+62)/15)**2<1
export const lookout=(x,z)=>((x+92)/10)**2+((z+56)/7)**2<1
export function free(x,z){
 const d=bank(x)-z
 return grove(x,z)||lookout(x,z)||abs(d-ridge(x))<5||
  d>139&&abs(x+65+12*sin(d*.05))<5||d>0&&d<83&&abs(x-creek(-z))<3.4
}
export const lowRoad=(x,row)=>south(x)+6.2+row*5.6+.56*sin(x*.23)
export const plan={}
// 一户比较同巷的几处门前，临水的老屋先落。台阶朝上街，窗向低处。
export function parcels(){
 const requests=[],r=random(1457),discard={地基:0,排水:0,门坡:0}
 const reject=k=>{discard[k]++}
 const fixed=rooms.map(h=>({...h,half:[1.92,1.4],top:3.2}))
 for(let row=-3;row<37;row++){
  const far=row<0
  for(let x=-191+r()*8;x<113;){
   const narrow=x< -44&&row>1&&row<16
   const w=narrow?2.5+1.08*r():2.9+2.1*r(),depth=narrow?1.79+.29*r():2.1+r()*.7,mid=x+w/2
   x+=w+.85+r()*.98
   if(far&&min(abs(mid+73),abs(mid-57))>15)continue
   const road=u=>far?lowRoad(u,-row-1):contour(u,row)
   const lane=road(mid),z=lane+2.78,d=bank(mid)-z
   if(!far&&(abs(mid)<17&&d<14||abs(mid-creek(-z))<5||abs(mid)<3.9||abs(mid+40)<3.25||abs(mid-65)<3.25||
     mid>snow(z)-24||abs(mid)<17&&d>21&&d<47||d>125&&r()<.18||r()<.025))continue
   const back=!far&&d>ridge(mid)
   const phase=!far&&row===0&&abs(mid)<75?0:far||back?3:r()<.09?4:d<20?1:2
   const preference=far?'浅湾':back?(abs(mid+65+12*sin(d*.05))<18?'竹阴':abs(mid)<25?'近路':d>162?'静院':'望岭'):abs(mid-creek(-z))<11&&d<80?'溪声':phase<2?'近埠':r()<.67?'望江':'晒背'
   const levels=far?1:middleHeight(mid,d,r)
   const options=[]
   for(const shift of [0,-.63,.63,-1.31,1.31]){
    const u=mid+shift,v=road(u)+2.78+.31*sin(u*.33+row)
    const side=far||back?-1:1
    const along=Math.atan((road(u-2)-road(u+2))/4)
    const cross=ground(u+1,v)-ground(u-1,v),fall=ground(u,v+1)-ground(u,v-1)
    const slope=Math.atan2(cross*Math.sign(fall),max(.35,abs(fall)))
    const yaw=(side<0?Math.PI:0)+.55*along+.32*max(-.75,min(.75,slope))
    const half=[abs(cos(yaw))*w*.5+abs(sin(yaw))*depth*.5,abs(sin(yaw))*w*.5+abs(cos(yaw))*depth*.5]
    const h={x:u,z:v,w,depth,yaw,levels,half,row}
    const base=bed(h,ground,(a,b,y)=>y>.65&&!free(a,b))
    if(!base||base.rise>2.06){reject('地基');continue}
    const floor=base.high+.063
    // 窗下及两侧至少一面有向外跌落的地面。排除被洼地四面围住的宅基。
    const drains=[[1,0],[-1,0],[0,1],[0,-1]].map(([i,j])=>{
     const a=i*(half[0]+.12),b=j*(half[1]+.12)
     return ground(u+a,v+b)-ground(u+a+i*.7,v+b+j*.7)
    })
    if(max(...drains)<=0){reject('排水');continue}
    // 门开在上坡侧。门到路沿的踏面按实测落差拆分。
    const sign=far?-1:side,street=far?road(u)+5.6:back?contour(u,row-1):road(u)
    const threshold=v-sign*(half[1]+.12)
    const end=ground(u,street)+.06
    if(sign*(threshold-street)<.34||abs(end-floor)>abs(threshold-street)*.93){reject('门坡');continue}
    const stream=abs(u-creek(-v)),water=far?v-south(u):bank(u)-v
    const spring=far?water:min(water,Math.hypot(stream,max(0,water-81)),abs(u-snow(v))-17)
    const target=far?[u,0,south(u)-8]:back?[u,floor+1,v-14]:[u,0,bank(u)+18]
    const eye=[u+sin(yaw)*(depth/2+.09),floor+(levels-1)*1.12+.46,v+cos(yaw)*(depth/2+.09)]
    options.push({...h,eye,target,threshold,street,sign,top:floor+levels*1.12+.78,
     outlet:drains.indexOf(max(...drains)),rise:base.rise,waterDistance:spring,grade:abs(fall)/2,floor})
   }
   if(options.length)requests.push({phase,preference,options})
  }
 }
 const permit=(h,all)=>{
  const {x,z,half:[a,b]}=h
  if(x< -28&&x> -43&&z+b> -3.9)return '埠路'
  if(h.row<0&&min(abs(x+73),abs(x-57))<a+.71)return '汲水径'
  if(h.row>=0&&[0,-40,65].some(k=>abs(x-k)<a+1.61))return '长阶'
  for(const p of all){
   const gap=abs(x-p.x)
   if(gap<a+p.half[0]+.65&&abs(z-p.z)<b+p.half[1]+.78)return '檐间'
   if(gap<a+.35&&abs(z-p.street)<b+.23||gap<p.half[0]+.35&&abs(h.street-p.z)<p.half[1]+.23)return '门径'
  }
 }
 const compare=(h,all,{preference})=>{
  let near=18
  for(const p of all)near=min(near,abs(p.x-h.x)+abs(p.z-h.z))
  const sight=outlook(h.eye,h.target,ground,all,.75)
  const sun=cos(h.yaw)
  // 朝南的窗也可能被上一排挡住冬阳。这里取一个固定的低日角作比较。
  const lit=preference==='晒背'&&outlook(h.eye,[h.eye[0],h.eye[1]+6,h.eye[2]+16],ground,all,.75)==='可见'
  const desire=preference==='望江'?(sight==='可见'?3:0)+.04*h.floor:
   preference==='晒背'?sun+(lit?1.5:0)-.45*h.grade:preference==='竹阴'?-sun-.034*abs(h.x+65+12*sin((bank(h.x)-h.z)*.05)):
   preference==='近路'?-abs(h.x)*.07:preference==='静院'?near*.08:
   preference==='望岭'?(sight==='可见'?2:0):preference==='近埠'?-.03*abs(h.x)-near*.07:-h.waterDistance*.18
  const value=desire-.44*h.rise-.3*h.grade-.01*h.waterDistance-.018*near
  return {value,facts:{first:sight}}
 }
 const {settled,rejected}=settleInOrder({requests,existing:fixed,permit,compare})
 const all=fixed.concat(settled)
 settled.forEach((h,i)=>{
  h.id='w'+i
  h.sight=outlook(h.eye,h.target,ground,all,.75,h)
  h.kind=h.row<0?'浅湾木屋':h.preference==='竹阴'?'竹院':h.preference==='溪声'?'溪廊':h.preference==='静院'?'石院':
   h.rise>1.19?'半坡挑楼':h.levels===1?'独窗宅':h.phase===4?'添廊楼':'叠窗楼'
 })
 Object.assign(plan,{phases,discard,rejected,requests:requests.length})
 return settled
}
function middleHeight(x,d,r){
 return x< -45&&d<84?(r()<.46?3:r()<.82?2:1):r()<.24?3:r()<.58?2:1
}
