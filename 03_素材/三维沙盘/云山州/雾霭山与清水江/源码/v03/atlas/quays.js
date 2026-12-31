// Shared models; the same tables, gangplank and quays appear from the street,
// the water and the eight camera positions. Only the ferry's passenger list changes.
import {catModel} from './cats.js'
import * as T from 'three'
const {sin,cos,PI}=Math
const oak=0x674634,reed=0xb58453,rope=0xb1966c,slate=0x666363
export function quays(scene,zone,animals,cx,tread,height){
 // Locate each map pin on a model, including the two passenger groups that
 // share the pier. Positions follow the actors when the scene is adjusted.
 const subjects={}
 const morning=new T.Group(),evening=new T.Group()
 scene.add(morning,evening)
 function cat(x,n,h,coat,pose,yaw,look,size=1,coatlet,hat=false,parent=scene){
  return catModel(parent,animals,{x,y:h,z:-n,coat,pose,size,yaw,look,coatlet,hat,seed:n})
 }
 function street(x,n,...args){return cat(cx(n)+x,n,tread(n)+.002,...args)}
 street(-1.39,9.46,'brown','sit',.06,.74,1,0x64564b)
 subjects.steps=street(.53,9.15,'grey','stand',2.9,-.95,.95,0x425565)
 street(1.51,8.13,'brown','stand',3.01,1.46,1,0x6f5d46)
 street(-1.26,5.18,'saddle','sit',.29,.81,.84)
 street(-.78,3.22,'ginger','stand',.31,.88,.8)
 street(.82,4.28,'tortie','stand',3.19,-.9,.86)
 subjects.slip=street(1.55,.68,'brown','stand',.18,1.23,1.04)
 street(.51,13.7,'chestnut','sit',-.48,-.41,.92)
 subjects.lane=street(-.91,54.2,'saddle','sit',-.7,.4,.86)
 street(.57,57.63,'brown','sit',.31,-.31)
 street(-.72,62.57,'tortie','stand',.86,1.39,.97)
 // Lookout on the west quay, clear of the landing and the route up the street.
 {
  const {stone,rod,lantern,finish}=zone(-6,4,59)
  // Raised terrace straddling the stone revetment.
  for(let j=0;j<12;j++){
   const h=3.16-j*.159
   stone(-3.23,8.38+j*.274,h/2,1.33,.31,h,slate)
  }
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)stone(-4.005+i*.51,7.04+j*.5,3.053,.505,.494,.225,slate)
  for(const x of [-4.15,-2.34]){
   stone(x,7.81,1.41,.299,.31,3.12,slate)
   stone(x,8.17,3.37,.12,.12,.58,slate)
  }
  stone(-3.24,8.17,3.54,2.1,.113,.106,slate)
  subjects.terrace=cat(-3.37,7.89,3.166,'brown','stand',1.93,1.23,1.23,0x867462)
  // Stone slip on the east of the timber pier.
  for(let j=0;j<10;j++){
   const h=.24+.122*j
   for(let k=0;k<3;k++)stone(1.03+.68*k,-1.88+j*.232,h/2,.675,.237,h,0x797776)
  }
  for(const x of [.72,2.66])for(const n of [-.98,-.06])rod([x,n,0],[x,n,.89+(n+1)*.33],.089)
  for(const x of [.72,2.66])rod([x,-.98,.76],[x,-.06,1.09],.014,rope)
  // Low waterside berth with a lamp post and mooring lines.
  for(let j=0;j<7;j++)stone(-3.38,.06+j*.37,.07+j*.14,1.54,.4,.26,0x6f6b66)
  for(const x of [-4.17,-2.77]){
   rod([x,1.59,0],[x,1.59,1.37],.108)
   rod([x,1.59,.82],[x,.39,.69],.026,rope)
  }
  for(let k=0;k<3;k++)stone(-3.87,3.24+.52*k,.45,1.78,.511,.98,slate)
  lantern(-4.36,3.76,1.32,.091)
  rod([-4.52,3.76,.92],[-4.52,3.76,1.62],.09)
  rod([-4.52,3.76,1.59],[-4.33,3.76,1.59],.035)
  stone(-2.22,3.36,1.06,1.45,2.33,.63,slate)
  subjects.berth=cat(-2.42,3.68,1.375,'grey','sit',3.37,1.29,1.1,0x897460)
  finish()
 }
 // Awnings and the open fish market at the south face of the existing shop.
 {
  const {piece,block,oval,rod,sheet,lantern,finish,random}=zone(14,33,48)
  const z=height(14,37)+.27
  function basket(x,n,r){
   for(let k=0;k<7;k++)piece('pole',x,n,z+.019+k*.036,2*r+k*.008,2*r+k*.008,.036,k%2?reed:oak)
   for(let j=0;j<15;j++){
    const a=j*PI*2/15
    rod([x+r*cos(a),n+r*sin(a),z],[x+(r+.03)*cos(a),n+(r+.03)*sin(a),z+.27],.013,reed)
   }
  }
  function fish(x,n,h,a,l){
   const at=u=>[x+cos(a)*l*u,n+sin(a)*l*u]
   oval(x,n,h,l,.21*l,.16*l,0xabb2aa,a)
   oval(x,n+.029,h+.009,l,.164*l,.142*l,0x476273,a)
   piece('cone',...at(-.47),h,.196*l,.08*l,.24*l,0x526673,a,0,-PI/2)
   for(const sign of [-1,1]){
    const [u,v]=at(.337)
    oval(u+sign*sin(a)*l*.07,v-sign*cos(a)*l*.07,h+.031*l,.036,.036,.029,0xc2b586)
    oval(u+sign*sin(a)*l*.078,v-sign*cos(a)*l*.078,h+.033*l,.022,.022,.018,0x111820)
    const [f,g]=at(.13)
    oval(f+sign*sin(a)*l*.106,g-sign*cos(a)*l*.106,h+.007,.124,.017,.052,0x6b7170,a,.18)
   }
   for(let j=-3;j<=3;j++)oval(...at(j*.049),h+.079*l,.021,.034,.011,0xe0e7de,a-.31)
  }
  for(const side of [-1,1])for(let i=0;i<4;i++){
   const x=12.92+i*2.53,n=31.44+side*.95
   block(x,n,z-2.1,2.53,1.91,4.182,slate)
   block(x,n+side*.665,z+.052,2.24,.46,.131,oak)
   for(const s of [-1,1]){
    block(x+s*1.1,n+side*.56,z+.98,.065,.065,1.97,oak)
    if(s>0||i%2)lantern(x+s*.87,n-side*.35,z+1.2,.079)
   }
   sheet(14,6,(u,v)=>[x+(u-.5)*2.6,n+side*(v-.49)*1.52,z+1.57+.38*v-.16*sin(u*PI)+.04*cos(18*u)],i%2?0x856e51:0x615345)
   for(let j=0;j<5;j++)block(x,n+(j-2)*.152,z+.345,2.25,.147,.061,oak)
   for(const s of [-1,1])for(const u of [-1,1])block(x+u*.91,n+s*.28,z+.14,.086,.086,.39,oak)
   basket(x+.73,n,.153)
   for(let k=0;k<4;k++)fish(x-.76+k*.355,n,z+.422,(side>0?-1.82:1.12)+random()*.44,.46+random()*.21)
   if(i||side<0)cat(x-.08,n+side*.64,z+.117,['tortie','brown','peach','saddle'][(i+side+1)%4],'sit',0,side===1?-.6:2.8,1.6,0x3e4b49)
   if(!i&&side>0)subjects.market=cat(x-.14,n-.772,z-.008,'grey','stand',2.23,1.72,1.51,0x615146,true)
   if(i>0)cat(x+.16,n-side*.59,z-.008,i%2?'brown':'grey','stand',side*1.64,1.44,1.04,0x604b38)
  }
  for(let j=0;j<3;j++)cat(15.25+1.78*j,31.44+sin(j)*.19,z-.008,['tux','brown','saddle','chestnut'][j],'stand',j%2?.15:3.23,j%2?1.21:-1.4,.91,0x6c5346)
  for(let j=0;j<4;j++){
   const x=14.44+j*2.45
   for(const s of [-1,1])block(x,31.44+s*2.06,z+1.04,2.46,.12,2.28,0x4e392d)
   sheet(12,7,(u,v)=>[x-1.24+u*2.48,29.36+v*4.17,z+2.4-.32*sin(v*PI)+.06*cos(u*8)],j%2?0x72503f:0x988262)
  }
  block(21.92,31.44,z+1.19,.12,4.24,2.5,0x3a2b28)
  // Wicker hamper and glazed jars at the end of the foreground table.
  basket(11.83,32.63,.179)
  for(let j=0;j<4;j++){
   const x=11.91+j*.281,n=32.676
   oval(x,n,z+.509,.26,.27,.295,j%2?0x374138:0x593724)
   piece('pole',x,n,z+.646,.16,.16,.05,oak)
   piece('pole',x,n,z+.673,.126,.126,.012,0x231913)
  }
  // Bundles of greens and a low woven rim around each produce tray.
  for(let j=0;j<3;j++){
   const x=12.47+2.53*j,n=30.29
   for(let i=0;i<3;i++)piece('pole',x,n,z+.397+i*.035,.59,.56,.035,i===1?reed:oak)
   for(let i=0;i<24;i++){
    const a=i*2.4
    oval(x+.144*sin(a),n+.138*cos(a),z+.536+.033*sin(i),.114,.159,.26,
     [0x486439,0x588143,0x899954,0x385031][i%4],a,.54)
   }
  }
  // Beam balance, weights and the hanging cord at the first stall.
  rod([12.25,32.61,z+.39],[12.25,32.61,z+1.05],.022)
  rod([11.88,32.61,z+.82],[12.58,32.61,z+.73],.026)
  rod([12.48,32.61,z+.74],[12.48,32.61,z+.59],.006,rope)
  piece('cone',12.48,32.61,z+.573,.089,.089,.103,0x584c36)
  finish()
 }
 // Ferry deck, bent bamboo hoops, woven canopy and the boarding ramp.
 {
  const {rod,block,piece,oval,sheet,finish}=zone(-2,-5,60)
  const x=-3.52,n=-5.56
  for(let k=0;k<21;k++)block(x+.128*(k-10),n,.266,.124,1.13,.056,0x714b37)
  const canopy=(u,v)=>[-4.99+u*1.59,n+.58*cos(v*PI),.34+1.03*sin(v*PI)]
  sheet(12,24,canopy,0x463b30)
  for(let k=0;k<=5;k++)for(let j=0;j<20;j++)rod(canopy(k/5,j/20),canopy(k/5,(j+1)/20),.032,reed)
  for(let i=0;i<11;i++){
   const t=i/10
   block(-.012-1.38*t,-4.429-1.082*t,.39+.142*t,.165,.544,.055,i%2?0x81593d:oak,.665,0,-.081)
  }
  for(const s of [-1,1])rod([.041+s*.16,-4.38-s*.21,.337],[-1.45+s*.16,-5.56-s*.21,.454],.061,oak)
  // Lashings on the near bollards and slack line down to the gunwale.
  for(const y of [-1.5,-2.82,-4.14])for(const x of [-.55,.55]){
   for(let k=0;k<3;k++)piece('pole',x,y,.49+k*.024,.167,.167,.022,0xa17a4e)
  }
  const lash=t=>[-.55-t*1.77,-4.14-t*1.22,.51-.32*sin(PI*t)-.15*t]
  for(let i=0;i<21;i++)rod(lash(i/21),lash((i+1)/21),.023,rope)
  // One trip with two passengers on each side of the plank.
  subjects.pier=cat(.012,-3.39,.411,'brown','stand',-1.93,1.38,1.12,0x335953,false,morning)
  cat(-.2,-4.14,.411,'peach','stand',-2.07,1.29,.78,0x41514c,false,morning)
  cat(-1.47,-5.49,.56,'saddle','sit',1.38,1.28,1.03,0x3b504d,false,morning)
  cat(-2.3,n,.294,'grey','sit',1.77,1.5,1.2,0x33353c,false,morning)
  // Six travellers following the planks in order, one boat cat at the bow.
  cat(.03,-2.86,.411,'brown','stand',-1.81,1.14,1.01,0x4c4b41,true,evening)
  cat(-.074,-3.49,.411,'peach','stand',-1.65,1.44,.95,0xb9522b,false,evening)
  cat(-.08,-4.11,.411,'patches','stand',-1.78,1.38,.95,0x69634d,false,evening)
  for(let j=0;j<3;j++){
   const t=.117+j*.38
   cat(-.012-1.38*t,-4.429-1.082*t,.427+.142*t,['tux','socks','tortie'][j],'stand',-2.48,1.53,.87,[0x353334,0x96343a,0xad955e][j],false,evening)
  }
  subjects.boat=cat(-2.25,n,.294,'peach','sit',1.34,1.64,1.32,0x817056,true,evening)
  for(const s of [-1,1])oval(-4.67,-5.15,1.48+s*.135,.083,.04,.103,0xe88d36,.12,0,s*.39)
  for(let j=0;j<14;j++){
   const x=.8+sin(4*j)*.44,n=-3.3+cos(2*j)*.36,h=1.21+.59*sin(j*5.3)
   piece('ball',x,n,h,.027,.013,.011,0x191719)
   for(let s of [-1,1])oval(x+s*.009,n,h+.011,.027,.014,.006,0xdbc18f,0,0,s*.91)
  }
  finish()
 }
 return {morning,evening,subjects}
}
