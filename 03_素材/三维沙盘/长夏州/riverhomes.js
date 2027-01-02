// 从窗板做回门槛。柳下这户面江，屋后进门。另两户推窗看石巷和小汊。
import {bank,sill} from './map.js'
import {oak,timber} from './craft.js'
export const rooms=[
 {x:-37.91,z:-10.37,angle:Math.PI,cat:'tortie',edge:0x207775},
 {x:-42.6,z:-9.2,angle:Math.PI/2,cat:'peach',edge:0xb7673a},
 {x:-37.8,z:1.2,angle:Math.PI/2,cat:'socks',edge:0x416798}
]
export const roomAt=(x,z)=>rooms.find(r=>r.x===x&&r.z===z)
export function roomPoint(r,u,v){
 const s=Math.sin(r.angle),c=Math.cos(r.angle)
 return [r.x+c*u+s*v,r.z-s*u+c*v]
}
export function inside(x,z){
 for(const r of rooms){
  const s=Math.sin(r.angle),c=Math.cos(r.angle)
  const u=Math.abs((x-r.x)*c-(z-r.z)*s),v=(x-r.x)*s+(z-r.z)*c
  if(u<r.half&&Math.abs(v)<r.f)return Math.min(1,(r.half-u)*4,(r.f-v)*2.5,(v+r.f)*3)
 }
 return 0
}
export function decorate(r,part,cat){
 const {half:h,f,edge}=r
 // 一边晒小鱼，一边给睡醒的猫留一盏水。藤席上还留着爪下那一块空。
 const mug=(u,v,y)=>{
  part(u,y+.032,v,.149,.064,.149,edge,0,'bud')
  part(u,y+.064,v,.127,.003,.127,0xb5dfdc,0,'post')
 }
 mug(.535,f-.44,.49)
 for(let i=0;i<8;i++)part(.48,.49,f-.25+i*.022,.34,.008,.021,i%2?oak:0xe1b980)
 for(let i=0;i<3;i++){
  const x=.38+i*.1
  part(x,.511,f-.17,.052,.032,.119,0xb28863,0,'round')
  part(x,.512,f-.105,.054,.018,.035,0x8e6244,0,'leaf')
 }
 for(const s of [-1,1]){
  part(s*(h-.17),.807,f-.1,.11,.6,.012,edge)
  for(let i=0;i<5;i++)part(s*(h-.17),.65+i*.04,f-.111,.11,.01,.01,0xe7c081)
 }
 part(0,1.09,f+.11,h*2,.039,.32,timber,.12)
 for(let i=0;i<14;i++)part((i-6.5)*h*.13,1.02,f+.21,h*.126,.134+.012*(i%4),.019,i%4?edge:0xe3cc98)
 for(let i=0;i<12;i++)part(-.436,.49,f-.53+.037*i,.54,.011,.036,i%4?0xe5c28e:edge)
 part(h-.213,.233,-f+.238,.215,.197,.26,oak)
 part(h-.213,.355,-f+.238,.14,.072,.14,0xf4bc63,0,'win')
 const [x,z]=roomPoint(r,-.436,f-.325)
 const resident=cat(x,bank+.496,z,r.cat,r===rooms[2]?'sleep':'loaf',.83,r.angle+.3)
 if(resident)resident.userData.neighbour=true
}
// 最后一段青石边缘磨出的两道青釉碎片，向着水钵。夜里靠帘下的一盏灯找拐角。
export function laneLife({box,put},cat){
 for(let i=0;i<18;i++){
  const bend=i>=10,x=bend?-35.75:-39.47+i*.38,z=bend?-11.79+(i-10)*.55:-11.84
  for(const k of [-1,1])put('leaf',x+(bend?.235*k:0),.569,z+(bend?0:.234*k),.087,.013,.081,i%3?0x438985:0xead491,.43*i)
 }
 for(const [x,z] of [[-35.41,-11.85],[-35.42,-7.49],[-37.36,-8.93],[-42.98,-11.43]]){
  box(x,.715,z,.088,.335,.079,timber)
  put('win',x,.88,z,.154,.138,.132,0xffc367)
  box(x,.96,z,.196,.036,.18,0x376168)
 }
 for(const [x,z,coat,pose,size,yaw] of [
  [-44.02,-12.71,'patches','loaf',.77,.5],[-43.69,-12.73,'ginger','loaf',.52,-.86],
  [-40.78,-11.37,'blue','sit',.89,2.38],[-38.46,-12.64,'tux','loaf',.94,.88],
  [-36.15,-9.12,'honey','loaf',.61,2.32],[-38.67,-8.89,'saddle','sleep',.86,-.73],
  [-38.58,-4.51,'brown','sit',.9,1.8],[-36.23,-3.11,'blue','loaf',.76,-2.4],
  [-27.81,-4.93,'patches','sit',.69,-.9],[-40.72,-13.76,'peach','loaf',.71,2.4]
 ]){
  const o=cat(x,bank,z,coat,pose,size,yaw)
  o.userData.verge=x
 }
}
