import {bank as B,river,shore,blocks,ponds,creek,hiddenRiver} from './map.js'
import {PI,sin,cos,abs,max,min,hypot,pick,rand,timber,oak,stone} from './craft.js'
export function summer({box,put,ball,beam},cat){
 const green=[0x438559,0x659d3b,0x7ab84e,0x3c9057,0x477d43]
 function tree(x,z,s,willow=false){
  const y=B+s*.65
  blocks.push({x,z,w:.048*s+.08,d:.048*s+.08,trunk:true})
  beam([x,B,z],[x+.06*s,y,z],.095*s,0x593e2f)
  const r=willow?10:s>5?16:5
  for(let i=0;i<r;i++){
   const a=i*2.4,R=s*(.09+.28*rand()),X=x+R*cos(a),Z=z+R*sin(a),Y=y+s*(.4-R/s+.17*rand())
   if(i%2===0||willow)beam([x+s*.045,y-.29*s,z],[X,Y,Z],s*.042)
   put('leaf',X,Y,Z,s*.58,s*(.31+rand()*.24),s*.55,pick(green),a)
   if(s>=4)put('leaf',X,Y+.15*s,Z,.38*s,.22*s,.32*s,pick([0x8fba47,0x99c645,0x6ea345]),-a)
  }
  if(!willow)return
  for(let i=0;i<66;i++){
   const a=i*2.4,R=s*(.33+rand()*.1),X=x+R*cos(a),Z=z+R*sin(a),Y=y+s*.09
   const l=s*(.28+rand()*.39)
   beam([X,Y,Z],[X+.11,Y-l,Z],.024,0x619434)
   for(let j=0;j<6;j++)put('leaf',X+.022*j,Y-j*l/6,Z,.19,l*.43,.112,pick([0x83b437,0x99be40,0x689c45]),a,.05)
  }
 }
 // Three roots along the inlet. The middle one faces the water.
 for(const z of [-10,-7.2,-1]){
  tree(-36.53,z,3.55,true)
  for(let k of [-1,1])beam([-36.53,.81,z],[-35.83,.565,z+k*.29],.139)
 }
 beam([-36.53,1.07,-10],[-34.48,1.42,-10],.36)
 cat(-34.96,1.54,-10,'socks','sleep',.86,PI/2)
 cat(-36.03,B,-7.15,'ginger','sleep',.82,.7)
 cat(-36.05,B,-7.36,'snow','loaf',.65,.52)
 tree(-40.57,60,7.6)
 box(-57,B+.007,61,106,.016,1.2,0xe1c985)
 for(let i=0;i<6;i++)for(let j=0;j<6;j++){
  const x=-100+i*20,z=31+j*12
  if(i===5&&j<4)continue
  const c=pick([0x9ac637,0xe2cf53,0x75ae47,0x9ecc36,0xd3de52,0x6ebb43])
  for(let k=-12;k<=12;k++)box(x+.1,.573,z+k*.414,18.9,.043,.395,c)
  for(let k=0;k<44;k++)put('leaf',x+18*(rand()-.5),.65,z+10*(rand()-.5),.17,.29,.28,c,rand()*6)
 }
 for(let i=0;i<460;i++){
  const x=-104+rand()*208,z=-85+rand()*174
  if(shore(x,z)<1.12||abs(x)<2||abs(z+48)<3&&x>15&&x<39||abs(x-68.5)<1.1||abs(z-6)<1&&x<0||abs(z+4)<1&&x<0||x<15&&z>22||x>14&&x<70&&z>12||
   x>-65&&x<-20&&z<13&&z>-22||x>14&&x<38&&z<-30&&z>-55||abs(z+23)<9&&x<-67||
   blocks.some(b=>abs(b.x-x)<b.w+.69&&abs(b.z-z)<b.d+.69))continue
  tree(x,z,1.7+rand()*3.4)
 }
 for(let i=0;i<190;i++){
  const x=rand()*238-119,z=rand()<.5?-87-rand()*6:94+rand()*4
  if(shore(x,z)>1&&z<89)tree(x,z,1.48+rand()*2.53)
 }
 for(const [x,z] of [[48,23],[49,38],[48,57],[50,70],[43,6],[9,22],[66,47],[64,77],[16,36],[29,-37],[-92,-22]])if(shore(x,z)>.9)tree(x,z,3.33,true)
 for(let j=0;j<62;j++){
  const x=9+rand()*6,z=26+rand()*12,h=2.8+rand()*2
  if(shore(x,z)<1)continue
  beam([x,B,z],[x+.22,h,z],.064,0x577438)
  for(let i=0;i<7;i++)put('leaf',x+.22+.19*cos(i*4),h-rand()*1.8,z+.22*sin(i*4),.8,.16,.34,pick(green),-i*4,.06,.5)
 }
 // Leave the boat a clear lane down the middle of each pond.
 function lotus(x,z,open,near=true){
  const y=near?.21+.64*rand():.028
  if(near)beam([x,-.05,z],[x,y,z],.018,0x458047)
  const size=.25+rand()*.39
  put('disk',x,y,z,size,1,size,pick([0x459f6d,0x59ae68,0x91c844,0x318d62,0x75bf67]),rand()*PI,near?rand()*.5-.25:0)
  if(!open)return
  const X=x+.13,Y=max(.58,y+.16)
  beam([X,0,z],[X,Y,z],.017,0x468b41)
  for(let i=0;i<9;i++){
   const a=i*PI*2/9
   put('leaf',X+.057*sin(a),Y+.044,z+.057*cos(a),.062,.139,.053,i%3?0xff9db8:0xffd9da,a,.91)
  }
  put('bud',X,Y+.06,z,.073,.074,.073,0xffbc36)
 }
 for(const [x,z,w,d] of ponds){
  const count=w*d*3.5
  for(let i=0;i<count;i++){
   const a=rand()*PI*2,r=.99*Math.sqrt(rand()),X=x+cos(a)*r*w,Z=z+sin(a)*r*d
   if(abs(X-x-1.7*sin(Z*.29))<1.1||abs(Z-z)<.68)continue
   lotus(X,Z,rand()<.127,rand()<.51)
  }
 }
 // Lotus leaves high enough to shade the window.
 for(let i=0;i<15;i++){
  const x=20.47+rand()*2.4,z=28+rand()*4.5,y=1.11+.36*rand()
  beam([x,0,z],[x,y,z],.018,0x437f43)
  put('disk',x,y,z,.55,1,.58,pick([0x459f6d,0x59ae68,0x91c844]),rand()*PI,.28)
  if(i%3===1)lotus(x,z+.27,true)
 }
 for(let i=0;i<460;i++){
  const z=10+76*rand(),x=creek(z)+(rand()<.5?1:-1)*(1.83+rand()*.45)
  if(abs(sin((z-18)*PI/16))>.23)lotus(x,z,rand()<.17)
 }
 // Hollow inverted picking tubs. Raise the near rim on a wooden block.
 for(let j=0;j<4;j++){
  const x=45.02,z=36+j*.725
  for(let k=0;k<16;k++){
   const a=k*PI/8,lift=.079*(1+sin(a))
   box(x+.28*sin(a),B+.208+lift,z+.28*cos(a),.113,.417,.035,k%2?oak:timber,a)
   for(let y of [.061,.36])box(x+.30*sin(a),B+y+lift,z+.30*cos(a),.121,.025,.016,0x62412f,a)
  }
  put('post',x,B+.496,z,.576,.029,.576,oak,0,0,.276)
  box(x+.23,B+.076,z-.137,.121,.152,.1,timber)
 }
 // Paper offcuts and a sketch on the south window ledge.
 cat(23.98,1.034,-39.31,'patches','loaf',.73,0)
 for(let i=0;i<7;i++)box(24.34+.08*rand(),1.039+i*.004,-39.17,.23,.004,.174,0xfff7db,rand()*.65)
 box(24.054,1.038,-39.085,.26,.006,.161,0xfffee4)
 for(let i=0;i<8;i++)ball(23.977+i*.018,1.042,-39.064+.013*sin(i*1.6),.018,.002,.025,0x6e869c)
 beam([23.858,1.052,-39.02],[23.9,1.052,-39.116],.013)
 cat(18.82,1.034,30,'blue','loaf',.9,PI/2)
 // Creek head. A tough green receptacle and its recessed seeds.
 const x=creek(74)-3.96
 cat(x,B,74,'peach','loaf',.85,PI/2)
 put('bud',x+.089,B+.027,73.934,.069,.054,.069,0x96aa37)
 for(let i=0;i<7;i++)ball(x+.021*sin(i*2*PI/7)+.089,B+.054,73.934+.021*cos(i*2*PI/7),.011,.006,.011,0x53632b)
 // Sandbar with vine shade and a row of melons.
 for(let i=0;i<3;i++){
  const x=-100+i*8
  for(let k of [-1,1])for(let j of [-1,1])box(x+k*1.56,1.09,-25+j,.067,1.11,.067,timber)
  for(let j=0;j<11;j++)box(x-1.6+.32*j,1.65,-25,.042,.05,2.3,oak)
  for(const j of [-1,1])box(x,1.606,-25+j,3.48,.06,.067,timber)
  for(let j=0;j<130;j++)put('leaf',x+rand()*3.6-1.8,1.696,-26+rand()*2,.48,.15,.32,pick(green),rand()*6)
 }
 for(let i=0;i<620;i++)put('leaf',-103+24*rand(),.65,-22.5+rand()*2.2,.48,.26,.45,pick(green),rand()*5)
 for(let i=0;i<27;i++){
  const x=-101+i*.73,z=-22.91
  ball(x,.718,z,.38,.338,.344,0x71a936)
  for(let k=0;k<6;k++)ball(x+.154*cos(PI*k/3),.72,z+.146*sin(PI*k/3),.056,.24,.051,0x416e3d)
 }
 cat(-95.91,B,-23.29,'peach','loaf',.64,0);cat(-95.91,B,-22.54,'tux','sit',1,PI)
 cat(46,B,40,'chestnut','loaf',.69,-1.43);cat(46,B,40.31,'snow','loaf',.7,-1.9)
 cat(-39.95,B+.016,60.61,'honey','loaf',.76,1)

 // Grass, wildflowers and old stones gather at the edge, never in the channel.
 for(let i=0;i<2350;i++){
  const z=rand()*92-4,k=i%3
  let x=(i%2?1:-1)*(.3+rand()*1.15)
  x=k===0?hiddenRiver(z)+Math.sign(x)*3.9+x:k===1?creek(z)+Math.sign(x)*2.45+x:32+Math.sign(x)*12.4*Math.sqrt(max(0,1-((z-40)/30)**2))+x
  if(shore(x,z)<.39||shore(x,z)>1.79||abs(x-46)<1.1||abs(z-74)<.5||abs(sin((z-18)*PI/16))<.2)continue
  const Y=min(B,shore(x,z)*.69)
  if(i%6===0)put('leaf',x,Y,z,.36,.24,.31,pick([0x9f977d,0xbcb483,0x89907c]),i)
  else{
   for(let j=-1;j<=1;j++)put('leaf',x+.04*j,Y+.052,z,.072,.15+rand()*.22,.08,pick(green),i,0,j*.54)
   if(i%7===1)put('leaf',x,Y+.18,z,.076,.064,.071,pick([0xffeb9a,0xfffbdb]))
  }
 }
 for(const [a,b] of [[48,13],[60,20],[64.9,26],[49.6,46],[47.6,52],[52.7,72],[55.4,71.1],[61,63],[57,81],[18.4,33],[14,39],[27,-40],[-36,8],[-25,-8],[-17,8],[-52,2]]){
  if(shore(a,b)<1||blocks.some(o=>abs(o.x-a)<o.w+.48&&abs(o.z-b)<o.d+.48))continue
  tree(a,b,2.6+rand()*2.7,b>10&&b<66)
  for(let j=0;j<13;j++)put('leaf',a+rand()*1.78-.89,B+.14,b+rand()*1.43-.74,.64,.5,.48,pick(green),j)
 }
 for(let j=0;j<17;j++){
  const z=12+j*4,x=hiddenRiver(z)+(j%2?6.42:-6.53)
  if(shore(x,z)>1)tree(x,z,3+rand()*2.5,j%5===1)
 }
 // Three shallow stands sheltered between the street and the inlet.
 for(let i=0;i<3;i++){
  const x=-27,z=-7+i*1.38
  box(x,.696,z,.53,.292,1.25,oak)
  for(const k of [-1,1])box(x+.24,1.076,z+k*.59,.047,1.05,.054,timber)
  box(x,1.552,z,1.24,.044,1.25,[0x4a7b81,0xc1703f,0xdab75e][i],0,0,.16)
  for(let j=0;j<5;j++){
   const b=z-.42+.21*j
   put('bud',x,.874,b,.18,.065,.18,i===1?0x5f7d80:0xe7caa1)
   put('post',x,.907,b,.152,.009,.152,[0xf7ad70,0xffefcf,0xffe0ab][i])
   if(i===0)for(let k=0;k<3;k++)ball(x+.04*cos(k*2.8),.914,b+.03*sin(k*2.8),.052,.032,.039,0xee8158)
  }
 }
 cat(-27.47,B,-6.98,'brown','sit',1,1.19)
 cat(-27.45,B,-6.52,'snow','stand',.68,2.61)
 cat(-26.52,B,-4.24,'tortie','loaf',.95,-1.63)
 cat(-40.35,.565,-17.07,'grey','sit',.78,PI-.34)
 cat(19.24,B,-47.22,'blue','stand',.83,1.82)
 cat(45.53,B,36.11,'saddle','loaf',.71,-1.7)
 cat(48.58,B,50.47,'ginger','stand',.68,1.17)
}
