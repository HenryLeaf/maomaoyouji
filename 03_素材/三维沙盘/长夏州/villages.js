import {roomAt,decorate} from './riverhomes.js'
import {sill,bank as B,river,shore,blocks,deck,spans,landings} from './map.js'
import {PI,sin,cos,abs,hypot,min,max,pick,rand,white,timber,oak,tile,stone} from './craft.js'
import {body} from '../共同营造/世界.js'
export function villages({put,box,ball,beam},cat){
 const roofs=[0x304454,0x405a64,0x46626c,0x344955,0x344557,0x536672]
 const homes=[]
 function house(x,z,w,d,yaw=0,tall=false,studio=false){
  const room=roomAt(x,z)
  if(room){
   if(room.angle===PI)[w,d]=[d,w]
   studio=true;yaw=room.angle
   Object.assign(room,{half:w/2,f:d/2})
  }
  const C=cos(yaw),S=sin(yaw),W=(abs(C)*w+abs(S)*d)/2,D=(abs(C)*d+abs(S)*w)/2
  if([-1,0,1].some(i=>[-1,0,1].some(j=>shore(x+W*i,z+D*j)<.92||Math.abs(x+W*i+32)<3.72&&z+D*j>7&&z+D*j<12.92)))return
  if(blocks.some(h=>abs(h.x-x)<W+h.w+.58&&abs(h.z-z)<D+h.d+.52))return
  blocks.push({x,z,w:W+.12,d:D+.12,room,studio,east:S>.5,f:d/2,half:w/2})
  const plaster=pick([0xfff6d8,0xf3e6c6,0xfff9ec,0xf1e1be]),roof=pick(roofs)
  const h=tall?2.24:1.22,f=d/2,pitch=.34+rand()*.13
  function part(u,v,l,a,b,c,col,rot=0,kind='box'){
   put(kind,x+C*u+S*l,B+v,z-S*u+C*l,a,b,c,col,yaw,rot)
  }
  part(0,.06,0,w+.13,.12,d+.18,stone)
  if(!studio)part(0,h/2+.06,0,w,h-.12,d,plaster)
  else{
   for(const s of [-1,1])part(s*(w+.64)/4,h/2,-f+.05,(w-.64)/2,h,.1,plaster)
   part(0,(h+.78)/2,-f+.05,.64,h-.78,.1,plaster)
   part(0,.058,-f-.23,.62,.025,.48,oak,-.284)
   for(const k of [-1,1])part(Math.min(.98,w/2-.1)*k,1.049,0,.074,.09,d,timber,0,'beam')
   for(const s of [-1,1])part(s*(w-.1)/2,h/2,0,.1,h,d,plaster)
   part(0,.23,f,w,.46,.09,timber)
   part(0,.466,f-.315,w,.036,.75,oak)
   part(0,.114,0,w,.042,d,oak)
   const {plank,angle}=sill
   part(0,.135+plank.y,f+plank.q,w-.2,plank.thick,plank.length,0xba895a,-angle)
   for(let j=1;j<9;j++){
    const [v,q]=sill.point(j/9)
    part(0,.137+v,f+q,w-.2,.006,.018,oak,-angle)
   }
   // 藤席和收沿，给窗下留一块真能睡的平地。
   for(let j=0;j<15;j++)part(-Math.min(.83,w/2-.36),.142,-f+.31+j*.032,.64,.014,.031,j%3?0xe4c183:0xd2a95e)
   for(const a of [-1,1]){
    part(-Math.min(.83,w/2-.36)+a*.27,.15,-f+.534,.03,.005,.49,0x427472)
    part(a*(w/2-.13),.303,f-.69,.063,.335,.06,timber)
    part(a*(w/2-.17),.296,f-1.03,.059,.25,.07,timber)
    part(a*(w/2-.17),.804,f-.04,.055,.68,.055,timber)
   }
   for(let j=-4;j<=4;j++)part(j*.27,.487,f-.32,.003,.004,.71,0x995d38)
   part(0,.47,f-.693,w-.14,.046,.028,timber)
   part(0,.861,-f-.12,1.22,.045,.39,tile,-.22)
   for(let i=0;i<5;i++)part(-.38+i*.19,.751,-f-.29,.18,.155,.013, S>.5?0x286467:0xb67845)

  }
  for(let i=0;i<6;i++){
   const span=d*(1-i/6)
   part(0,h+(i+.5)*f*pitch/6,0,w,f*pitch/6,span,plaster)
  }
  for(const s of [-1,1]){
   const reach=f+.27
   part(0,h+(f-reach/2)*pitch+.065,s*reach/2,w+.49,.093,reach*hypot(1,pitch),roof,s*Math.atan(pitch))
   part(0,h-.015,s*reach,w+.54,.075,.079,roof)
   for(const k of [-1,1]){
    part(k*(w/2-.023),h/2,s*f,.086,h,.086,timber)
    part(k*(w/2+.21),h+(f-reach/2)*pitch+.11,s*reach/2,.074,.1,reach*hypot(1,pitch),roof,s*Math.atan(pitch))
   }
   part(0,h-.09,s*(f+.01),w,.09,.07,timber)
  }
  part(0,h+f*pitch+.15,0,w+.65,.116,.142,roof)
  if(!studio){
   for(let level=0;level<(tall?2:1);level++){
    const y=level*1.03+.547
    for(const sign of [-1,1]){
     const u=sign*w*.29
     for(const side of [-1,1]){
      part(u,y,side*(f+.018),.38,.346,.049,timber)
      part(u,y,side*(f+.045),.31,.267,.022,0xfff2cd,0,'win')
      part(u,y,side*(f+.064),.024,.28,.02,timber)
      part(u,y-.172,side*(f+.046),.47,.04,.137,oak)
     }
     part(sign*(w/2+.01),y,0,.066,.29,.34,timber)
    }
    if(level)part(0,1.14,0,w+.12,.108,d+.12,timber)
   }
   const door=body.door
   part(0,.12+door.h2/2,f+.015,door.w2+.12,door.h2+.03,.09,timber)
   part(0,.12+door.h2/2,f+.066,door.w2,door.h2,.025,pick([oak,0x83452b,0x38413d]))
   part(0,.064,f+.13,.72,.13,.28,stone)
   part(0,.031,f+.355,.85,.062,.19,stone)
   if(rand()<.44){
    part(0,.838,f+.22,1.06,.048,.59,pick([0x337b86,0xe4b968,0xde6d41,0x9eb4ab]),.22)
    part(.41,.622,f+.29,.135,.19,.135,0xe37a39,0,'win')
   }
  }
  if(room){
   // 消耗旧门板和檐布的取色次数，保住后续街坊与树荫。
   rand();if(rand()<.44)rand()
   decorate(room,part,cat)
  }
  homes.push({x,z,w,d,yaw,h,tall,studio,part})
 }
 function lane(x,z,w,d){
  const along=w>d,n=Math.ceil(max(w,d)/.64),unit=max(w,d)/n
  for(let i=0;i<n;i++){
   const off=unit*(i-(n-1)/2)
   box(x+(along?off:0),B+(along?.005:.003),z+(along?0:off),along?unit-.004:w,.017,along?d:unit-.004,pick([0xccc2a4,0xc8ba94,0xe0cfac,0xdaceb0]))
  }
 }
 function arch(x,z,angle,len,w,steps){
  const C=cos(angle),S=sin(angle)
  const point=(u,l)=>[x+u*C+l*S,z-u*S+l*C]
  for(let i=0;i<steps;i++){
   const a=len/steps,u=-len/2+a*(i+.5),[X,Z]=point(u,0),y=deck(X,Z)
   const [x0,z0]=point(u-a*.5,0),[x1,z1]=point(u+a*.5,0)
   const slope=Math.atan((deck(x1,z1)-deck(x0,z0))/a)
   put('box',X,y-.085,Z,a/cos(slope)+.002,.17,w,pick([0xc5b99e,0xd9ceb4,0xd9ccb0]),angle,0,slope)
   for(const s of [-1,1]){
    const [xx,zz]=point(u,s*(w/2-.04))
    put('box',xx,y+.148,zz,a/cos(slope)+.006,.047,.055,timber,angle,0,slope)
    if(i%3===0)box(xx,y+.09,zz,.084,.28,.084,timber)
   }
   if(abs(u)>len*.35||len>25&&abs(u)>5&&i%6===0)box(X,(y-1.16)/2,Z,a,y+.84,w-.09,stone,angle)
  }
 }
 for(const z of spans){
  arch(54,z,0,10,1.3,36)
  lane(47.5,z,3,1.05);lane(64,z,10,1.05)
 }
 lane(46,43,1.03,65);lane(68.5,42,1.24,67)
 arch(0,-24,PI/2,34,1.82,98)
 for(const z of [-4,6]){arch(-32,z,0,9,1.4,36);lane(-50,z,27,1.3);lane(-14,z,27,1.3)}
 lane(0,6,1.8,26);lane(0,-48,1.8,14)
 lane(-14,14.8,30,1.26);lane(-50,14.8,32,1.26)
 // 旧埠先有根、桥、凉廊和穿屋的缺口。沿这几条旧路留住第一批人家。
 for(const [x,z,yaw] of [
  [-42.6,-9.2,1.48],[-46.8,-8.9,-.12],[-52,-8.85,.07],[-57.5,-8.1,.33],
  [-37.8,1.2,1.42],[-41.6,1.3,-.31],[-47,.4,.21],[-50.2,1,.15],
  [-24.7,.38,-1.64],[-20.7,1,.16],[-14,.6,-.21],[-10,-8.4,.23],[-6,-8.5,-.04],
  [-36.9,11.1,1.49],[-41,10.2,-.22],[-24,9.9,-1.5],[-18.7,9.5,.15],
  [17,-42,.01],[31.1,-40.9,.03],[39,-44,-.21],[12,-47,.24],[34,-53.6,.18]]){
  house(x,z,2.3+.76*rand(),2.06+.47*rand(),yaw,rand()<.53)
 }
 for(const [x,z,angle] of [[51,25,.16],[51.1,28,.17],[52,42,-.28],[52,58,-.34],[52.7,61,-.26],[50.1,75,-.25],[54,77,.1],[64,15,-.3],[62.5,31,-.3],[63,37,.27],[62.6,47,-.12],[62.7,68.5,.18]]){
  house(x,z,2.53,2.16,PI/2+angle+(x>60?PI:0),rand()<.29)
 }
 house(24,-40,3,2.4,0,false,true)
 house(18,30,2.75,2.28,PI/2,false,true)
 // A gap between the walls on the last stretch down to the landing.
 house(-37.91,-10.37,2.12,1.67,-PI/2)
 lane(-40,-9.09,1.1,9.94)
 // Cool gallery facing the water, with unobstructed passage under the eaves.
 for(let i=0;i<11;i++){
  const x=-61+i*1.6
  for(const s of [-1,1])box(x,1.1,-12+s*.55,.08,1.12,.08,timber)
  if(i<10){
   box(x+.8,.6,-12,1.6,.1,1.38,oak)
   for(const s of [-1,1])box(x+.8,1.75,-12+s*.43,1.62,.077,.944,tile,0,s*.37)
   if(i%2===0)cat(x+.8,.65,-12.27,pick(['brown','socks','ginger','snow','tux']),i%4?'loaf':'sleep',.98,rand()*6)
  }
 }
 for(const [x,z,depth,s] of landings){
  for(let j=0;j<15;j++)box(x,.51,z+s*j*depth/15,1.76,.11,depth/15-.009,pick([oak,0xaa6e40]))
  for(const k of [-1,1])for(let j=0;j<4;j++)put('post',x+.81*k,-.34,z+s*j*depth/3.3,.1,2.12,.1,timber)
 }
 // A paper drying yard, with the lower edge of the sheets left free.
 for(let i=0;i<3;i++){
  const x=19+i*6,z=-49+i*.86
  box(x,1.23,z,4,1.36,.122,timber)
  for(let j=0;j<7;j++)box(x-1.64+.54*j,1.31,z+.087,.50,.86+rand()*.14,.016,white,0,-.028)
  for(const dx of [-1,1])box(x+dx,.744,z+1.24,1.57,.39,.7,oak)
 }
 return homes
}
