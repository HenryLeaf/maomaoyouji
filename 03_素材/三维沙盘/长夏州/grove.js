import {bend,other} from './waterways.js'
import {bank as B,river,shore,blocks,ponds,creek} from './map.js'
import {PI,sin,cos,abs,max,min,hypot,pick,rand,timber,oak,stone} from './craft.js'
export function summer({box,put,ball,beam},cat,stock={put,ball},pond={put,beam}){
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
   // 给已有屋顶让出实际净空。仍按同一顺序取随机数，别处的树不迁。
   const drop=s*(.28+rand()*.39)
   const l=blocks.some(b=>b.room&&abs(X-b.x)<b.w+.24&&abs(Z-b.z)<b.d+.28)?min(drop,.41):drop
   beam([X,Y,Z],[X+.11,Y-l,Z],.024,0x619434)
   for(let j=0;j<6;j++)put('leaf',X+.022*j,Y-j*l/6,Z,.19,l*.43,.112,pick([0x83b437,0x99be40,0x689c45]),a,.05)
  }
 }
 // Three roots along the inlet. The middle one faces the water.
 for(const z of [-10,-7.2,-1]){
  tree(-36.53,z,3.55,true)
  for(let k of [-1,1])beam([-36.53,.76,z],[-35.83,.565,z+k*.455],.109)
 }
 beam([-36.53,1.07,-10],[-34.48,1.42,-10],.36)
 cat(-34.96,1.54,-10,'socks','sleep',.86,PI/2)
 for(let i=0;i<56;i++){
  const a=2.4*i,r=.363+.011*(i%6)
  put('leaf',-36.11+r*cos(a),B+.014,-7.244+r*.79*sin(a),.099,.026,.042,i%3?0xa7b349:0xdec976,a)
 }
 cat(-36.03,B,-7.15,'ginger','sleep',.82,1.28).userData.life='ginger'
 cat(-36.05,B,-7.36,'snow','loaf',.71,1.23).userData.life='white'
 tree(-40.57,60,7.6)
 for(const [x,z] of [[48,23],[49,38],[48,57],[50,70],[43,6],[9,22.2],[66,47],[64,77],[16,36],[29,-37]])if(shore(x,z)>.9)tree(x,z,3.33,true)
 for(let j=0;j<62;j++){
  const x=9+rand()*6,z=26+rand()*12,h=2.8+rand()*2
  if(shore(x,z)<1)continue
  beam([x,B,z],[x+.22,h,z],.047,0x577438)
  for(let j=1;j<10;j++)put('post',x+.022*j,B+(h-B)*.1*j,z,.058,.024,.059,0x93a758,0,0,-.059)
  for(let i=0;i<7;i++){
   const a=i*4,H=h-rand()*1.8,C=pick(green),u=cos(a),v=sin(a)
   beam([x+.14,H-.13,z],[x+.18+.45*u,H+.03,z+.45*v],.014,0x577438)
   for(let j=0;j<4;j++){
    const off=j%2?1:-1
    put('leaf',x+.18+(.24+.07*j)*u-.053*v*off,H-.04+.031*j,z+(.24+.07*j)*v+.053*u*off,.34,.026,.073,C,-a+.41*off,.09,-.42)
   }
  }
 }
 // Leave the boat a clear lane down the middle of each pond.
 function lotus(x,z,open,near=true){
  const y=near?.21+.64*rand():.028
  if(near)pond.beam([x,-.05,z],[x,y,z],.018,0x458047)
  const size=.25+rand()*.39
  pond.put('disk',x,y,z,size,1,size,pick([0x459f6d,0x59ae68,0x91c844,0x318d62,0x75bf67]),rand()*PI,near?rand()*.5-.25:0)
  if(!open)return
  const X=x+.13,Y=max(.58,y+.16)
  pond.beam([X,0,z],[X,Y,z],.017,0x468b41)
  for(let i=0;i<9;i++){
   const a=i*PI*2/9
   pond.put('leaf',X+.057*sin(a),Y+.044,z+.057*cos(a),.062,.139,.053,i%3?0xff9db8:0xffd9da,a,.91)
  }
  pond.put('bud',X,Y+.06,z,.073,.074,.073,0xffbc36)
 }
 for(const [x,z,w,d] of ponds){
  const count=w*d*3.5
  for(let i=0;i<count;i++){
   const a=rand()*PI*2,r=.99*Math.sqrt(rand()),X=x+cos(a)*r*w,Z=z+sin(a)*r*d
   if(abs(X-bend(Z))<1.86||abs(X-other(Z))<2.05)continue
   lotus(X,Z,rand()<.127,rand()<.51)
  }
 }
 // 近水的花梗高过坐猫，留出真正撑篙的宽度。岔开的两条水道绕过同一片荷。
 for(let i=0;i<730;i++){
  const z=30+rand()*37,x=bend(z)+(rand()<.5?-1:1)*(1.84+rand()*3.6)
  if(abs(x-other(z))<1.92||shore(x,z)>-.12)continue
  const y=.76+rand()*.71
  pond.beam([x,-.12,z],[x,y,z],.022,0x558143)
  pond.put('disk',x,y,z,.58+rand()*.41,1,.64+rand()*.35,pick([0x497f59,0x67993d,0x87b740,0x3c895d]),rand()*PI,.4*rand()-.2)
  if(i%5===0)lotus(x,z+.18,true)
 }
 // Lotus leaves high enough to shade the window.
 for(let i=0;i<15;i++){
  const x=20.37+rand()*.57,z=28+rand()*4.5,y=1.11+.36*rand()
  pond.beam([x,0,z],[x,y,z],.018,0x437f43)
  pond.put('disk',x,y,z,.55,1,.58,pick([0x459f6d,0x59ae68,0x91c844]),rand()*PI,.28)
  if(i%3===1)lotus(x,z+.27,true)
 }
 for(let i=0;i<460;i++){
  const z=10+76*rand(),x=creek(z)+(rand()<.5?1:-1)*(1.83+rand()*.45)
  if(abs(sin((z-18)*PI/16))>.23)lotus(x,z,rand()<.17)
 }
 // Hollow inverted picking tubs. Raise the near rim on a wooden block.
 for(let j=0;j<4;j++){
  const x=45.02,z=36+j*.725
  box(x+.035,B-.125,z,.77,.25,.73,0x928673)
  for(let k=0;k<16;k++){
   const a=k*PI/8,lift=.079*(1+sin(a))
   box(x+.28*sin(a),B+.208+lift,z+.28*cos(a),.113,.417,.035,k%2?oak:timber,a)
   for(let y of [.061,.36])box(x+.30*sin(a),B+y+lift,z+.30*cos(a),.121,.025,.016,0x62412f,a)
  }
  put('post',x,B+.496,z,.576,.029,.576,oak,0,0,.276)
  box(x+.23,B+.076,z-.137,.121,.152,.1,timber)
 }
 // Paper offcuts and a sketch on the south window ledge.
 cat(23.98,1.034,-39.245,'patches','loaf',.73,0).userData.life='artist'
 for(let i=0;i<7;i++)box(24.34+.08*rand(),1.039+i*.004,-39.17,.23,.004,.174,0xfff7db,rand()*.65)


 beam([23.858,1.052,-39.02],[23.9,1.052,-39.116],.013)
 cat(18.82,1.034,30,'blue','loaf',.9,PI/2).userData.life='window'
 // Creek head. A tough green receptacle and its recessed seeds.
 const x=creek(74)-3.96
 for(let j=0;j<61;j++){
  const a=j*2.4,l=.34+.047*(j%6)
  const X=x+cos(a)*l,Z=74+sin(a)*l
  if(X>x&&Z<74.07)continue
  put('leaf',X,B+.042,Z,.059,.127,.041,j%2?0x90ae37:0x659648,j,.33)
 }
 for(let j=0;j<5;j++)ball(x+.083+.022*j,B+.009,74.047+.019*sin(j*3.6),.019,.017,.021,0xa29f42)

 cat(x,B,74,'peach','loaf',.85,PI/2).userData.life='pod'
 put('bud',x+.078,B+.024,73.94,.072,.048,.072,0x96aa37)
 for(let i=0;i<7;i++){
  const X=x+.023*sin(i*2*PI/7)+.078,Z=73.94+.023*cos(i*2*PI/7)
  ball(X,B+.048,Z,.014,.006,.014,0x485d24)
  if(i!==1)ball(X,B+.05,Z,.012,.008,.012,0xb9c954)
 }
 cat(46,B,40,'chestnut','loaf',.69,-1.43);cat(46,B,40.31,'snow','loaf',.7,-1.9)
 cat(-39.95,B,60.61,'honey','loaf',.76,1)

 // Grass, wildflowers and old stones gather at the edge, never in the channel.
 for(let i=0;i<2350;i++){
  const z=rand()*73+13,k=1+i%2
  let x=(i%2?1:-1)*(.3+rand()*1.15)
  x=k===1?creek(z)+Math.sign(x)*2.45+x:32+Math.sign(x)*12.4*Math.sqrt(max(0,1-((z-40)/30)**2))+x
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
 box(-26.534,B+.1165,-6.78,.398,.233,.74,oak)
 for(const s of [-1,1])box(-26.534,B+.104,-6.78+s*.605,.398,.028,.525,timber,0,s*Math.atan2(.233,.47))
 // Three shallow stands sheltered between the street and the inlet.
 for(let i=0;i<3;i++){
  const x=i===2?-25.12:-27,z=i===2?-5.84:-7+i*1.38
  box(x,.696,z,.53,.292,1.25,oak)
  for(const k of [-1,1])box(x+.24,1.076,z+k*.59,.047,1.05,.054,timber)
  box(x,1.552,z,1.24,.044,1.25,[0x4a7b81,0xc1703f,0xdab75e][i],0,0,.16)
  for(let j=0;j<5;j++){
   const b=z-.42+.21*j
   if(i===0&&j===3)continue
   stock.put('bud',x,.874,b,.18,.065,.18,i===1?0x5f7d80:0xe7caa1)
   stock.put('post',x,.907,b,.152,.009,.152,[0xf7ad70,0xffefcf,0xffe0ab][i])
   if(i===0)for(let k=0;k<3;k++)stock.ball(x+.04*cos(k*2.8),.914,b+.03*sin(k*2.8),.052,.032,.039,0xee8158)
  }
 }
 box(-27.465,.771,-6.89,.411,.146,1.07,timber)
 for(const z of [-7.32,-6.49])box(-27.45,.624,z,.328,.148,.073,oak)
 box(-27.69,.625,-6.49,.182,.15,.28,oak)
 cat(-27.38,.844,-6.84,'brown','loaf',.95,1.61).userData.life='bowl'
 cat(-27.344,.844,-6.539,'saddle','loaf',.68,1.73).userData.life='small'
 cat(-24.67,B,-5.84,'tortie','loaf',.95,-1.63).userData.morning=true
 cat(-40.35,.565,-17.07,'grey','loaf',.78,.34).userData.quay=true
 cat(19.24,B,-47.22,'blue','stand',.83,1.82)
 cat(45.408,B,36.11,'saddle','loaf',.71,-1.66).userData.life='tap'
 cat(45.175,B,36.011,'grey','loaf',.54,1.39).userData.life='hidden'
 cat(48.58,B,50.47,'ginger','stand',.68,1.17)
}
