// Local metre coordinates match the survey: east, north, then height.
// Batch repeated details by neighbourhood, keeping roofs and rigging in 3D.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {grain} from './detail.js'
const {sin,cos,PI,abs}=Math
const beam=0x452e24,tile=0x2c3036,oak=0x674333,wall=0x948476
export function workshop(scene,lights){
 const shapes={
  wood:new T.BoxGeometry(),stone:new RoundedBoxGeometry(1,1,1,1,.047),
  pole:new T.CylinderGeometry(.5,.5,1,8),leaf:new T.IcosahedronGeometry(.58,0),
  ball:new T.SphereGeometry(.5,12,9),lamp:new T.SphereGeometry(.5,16,12),
  cone:new T.ConeGeometry(.5,1,12)
 }
 const timber=grain()
 const matte=new T.MeshLambertMaterial(),luminous=new T.MeshBasicMaterial()
 const materials={wood:new T.MeshLambertMaterial({map:timber}),lamp:luminous,
  stone:new T.MeshPhongMaterial({shininess:37,specular:0x665847})}
 const fabric=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 const objects=[],point=([x,n,h])=>new T.Vector3(x,h,-n)
 let seed=9876
 const random=()=> (seed=seed*16807%2147483647)/2147483647
 function zone(x,n,r){
  const items={},vertices=[],colors=[],index=[],o=new T.Object3D()
  function save(kind,c){
   o.updateMatrix()
   ;(items[kind]??=[]).push([o.matrix.clone(),new T.Color(c)])
  }
  function piece(kind,x,n,h,w,d,l,c,az=0,pitch=0,roll=0){
   o.position.set(x,h,-n)
   o.scale.set(w,l,d)
   o.rotation.set(pitch,az,roll,'YXZ')
   save(kind,c)
  }
  const block=(...a)=>piece('wood',...a)
  const stone=(...a)=>piece('stone',...a)
  const oval=(...a)=>piece('ball',...a)
  const vertical=new T.Vector3(0,1,0)
  function rod(from,to,width,c=beam){
   const a=point(from),b=point(to),v=b.clone().sub(a)
   o.position.lerpVectors(a,b,.5)
   o.scale.set(width,v.length(),width)
   o.quaternion.setFromUnitVectors(vertical,v.normalize())
   save('pole',c)
  }
  function sheet(cols,rows,surface,c){
   const color=new T.Color(c)
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const [x,n,h]=surface(i/cols,j/rows)
    const k=vertices.length/3,p=k-cols-1
    vertices.push(x,h,-n)
    colors.push(color.r,color.g,color.b)
    if(i&&j)index.push(p-1,k-1,p,k-1,k,p)
   }
  }
  function lantern(x,n,h,r=.105){
   piece('lamp',x,n,h,2*r,2*r,2.65*r,0xffbc6a)
   for(const s of [-1,1])piece('pole',x,n,h+s*r*1.21,1.26*r,1.26*r,r*.22,beam)
   for(let j=-2;j<=2;j++){
    const size=2.03*r*Math.sqrt(1-(j*.34)**2)
    piece('pole',x,n,h+j*r*.45,size,size,.056*r,0xa9562a)
   }
   rod([x,n,h+r*1.31],[x,n,h+3.1*r],.013)
   rod([x,n,h-r*1.28],[x,n,h-r*2.24],.024,0x9f452a)
   lights.push([x,h,-n,r*1.5])
  }
  // Curved eaves, separate ridge caps and rolled edges, including the gable ends.
  function roof(x,n,h,w,d,rise,fine=false,hip=.27){
   for(const s of [-1,1]){
    const at=(u,v)=>{
     const t=(u-.5)*2
     return [x+t*w*.5*(1-hip*(1-v)),n+s*v*d*.5,
      h+rise*((1-v)**1.56+.25*t**6*(.35+v*.65))]
    }
    sheet(20,6,at,tile)
    for(let i=0;i<20;i++)rod(at(i/20,1),at((i+1)/20,1),.039*d,0x322b29)
    for(const u of [0,1])for(let j=0;j<6;j++)rod(at(u,j/6),at(u,(j+1)/6),.036*d,0x454447)
    if(fine){
     const count=Math.ceil(w/.153)
     for(let j=0;j<=count;j++){
      const u=j/count
      for(let k=0;k<5;k++)rod(at(u,k/5),at(u,(k+1)/5),.048,0x3f4348)
     }
    }
   }
   rod([x-w*(1-hip)*.51,n,h+rise],[x+w*(1-hip)*.51,n,h+rise],d*.05,tile)
  }
  function finish(){
   const group=new T.Group()
   for(const [kind,list] of Object.entries(items)){
    const mesh=new T.InstancedMesh(shapes[kind],materials[kind]||matte,list.length)
    list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
    group.add(mesh)
   }
   if(vertices.length){
    const g=new T.BufferGeometry()
    for(const [name,data] of [['position',vertices],['color',colors]])g.setAttribute(name,new T.Float32BufferAttribute(data,3))
    g.setIndex(index);g.computeVertexNormals()
    group.add(new T.Mesh(g,fabric))
   }
   for(const child of group.children)child.castShadow=child.receiveShadow=r<200&&child.material!==luminous
   scene.add(group)
   objects.push({x,n,r,group})
  }
  return {block,piece,stone,oval,rod,lantern,roof,sheet,finish,random}
 }
 return {zone,objects}
}

// Set the high roofs above the trail's bend. Keep the trail open on the east.
export function skyline(zone){
 const {block,roof,rod,piece,sheet,finish,random}=zone(2,350,620)
 function hall(x,n,h,w,count){
  const d=w*.63,level=w*.18
  block(x,n,h*.5,w*1.18,d*1.14,h,0x56535a)
  for(let k=0;k<count;k++){
   const size=w*(1-k*.105),y=h+level*k
   block(x,n,y+level*.45,size,d,level,0x49312b)
   block(x,n,y+level*.03,size*1.08,d*1.09,level*.17,0x363239)
   for(let j=-4;j<=4;j++){
    block(x+size*.117*j,n-d*.502,y+level*.46,.017*w,.018*w,level,beam)
    if(j%3===1)block(x+size*.117*j+.03*w,n-d*.51,y+level*.52,.018*w,.024*w,level*.24,0xb9602e)
   }
   roof(x,n,y+level*.93,size*1.34,d*1.41,level*(k===count-1?1.31:.55),false,k===count-1?.55:.22)
  }
  const top=h+level*(count+1.15)
  rod([x,n,top-level],[x,n,top+level*.42],w*.024,tile)
  for(const s of [-1,1]){
   const a=x+s*w*.66,b=n-d*.45
   rod([a,b,h],[a,b,h+level*2],w*.011,beam)
   sheet(4,2,(u,v)=>[a+u*level*.91,b+.22*sin(6*u),h+level*(1.96-.57*v-.26*u)],0x9e542f)
  }
 }
 for(let k=0;k<3;k++)for(const s of [-1,1]){
  hall(2+s*(27+21*k),328-k*25,115-k*13,25-3*k,2)
  hall(1+s*(56+20*k),392-29*k,124-k*9,23,1)
 }
 hall(4,346,126,59,4)
 hall(-4,307,101,31,2)
 for(let i=0;i<100;i++){
  const side=i%2?1:-1,n=226+random()*180
  const x=side*(61+random()*112),h=n*(.22+random()*.123)+abs(x)*.065
  piece('leaf',x,n,h*.34,48,74,h*1.16,0x353e43,i)
 }
 finish()
}

// Two-storey timber galleries over the water and the lower flights of stairs.
export function lowerStreet(zone,cx,tread){
 const {block,stone,rod,roof,lantern,piece,finish,random,sheet}=zone(0,19,75)
 function gallery(side,n,width,d){
  const h=tread(n)+.11,x=side<0?((n<=21?-4.72:-2.87)-width/2):cx(n)+side*(3.34+width/2)
  const edge=x-side*width/2
  if(side<0 && n<=21)stone(edge+1.04,n,h/2-.08,2.41,d,h,0x655e57)
  const eaves=3.3+random()*.7
  block(x,n,(h-.4)/2,width+.1,d,h+.36,0x534f48)
  for(let i=0;i<=5;i++)block(x+width*(i/5-.5),n+d/2,h+1.6,.13,.095,3.2,beam)
  block(x,n,h+eaves/2,width,d,eaves,wall)
  for(let i=0;i<=4;i++){
   const a=x+(i/4-.5)*width
   block(a,n-d/2,h+eaves*.5,.125,.15,eaves,beam)
   if(i<4)for(let j=0;j<2;j++){
    block(a+width/8,n-d/2-.07,h+.82+j*1.7,width*.185,.055,.91,0x241f20)
    for(let k=-2;k<=2;k++)block(a+width/8+k*.102,n-d/2-.11,h+.82+j*1.7,.027,.05,.91,beam)
   }
  }
  for(let j=0;j<3;j++)block(x,n-d/2-.05,h+j*1.64,width+.2,.13,.16,beam)
  for(let i=0;i<=4;i++){
   const b=n+d*(i/4-.5)
   block(edge,b,h+1.69,.16,.16,3.38,beam)
   block(edge-side*.72,b,h+.79,.098,.1,1.58,beam)
   if(i<4){
    block(edge-side*.044,b+d/8,h+.75,.05,d*.208,1.47,i===1?0x1e1917:0x4a3128)
    for(let k=-2;k<=2;k++)block(edge-side*.085,b+d/8+k*.12,h+.77,.06,.025,1.5,oak)
   }
  }
  block(edge-side*.51,n,h-.06,1.32,d,.16,0x6e6a62)
  block(edge-side*.56,n,h+1.64,1.32,d+.16,.16,beam)
  block(edge-side*1.17,n,h+2.17,.09,d,.086,oak)
  for(let i=0;i<=21;i++)block(edge-side*1.17,n+d*(i/21-.5),h+1.89,.045,.046,.55,beam)
  block(edge-side*.63,n,h+1.46,1.7,d+.5,.09,tile,0,0,.16*side)
  for(let j=0;j<2;j++)lantern(edge-side*1.12,n+d*(j-.5)*.64,h+1.08,.115)
  roof(x,n,h+eaves,width+1.59,d+1.48,1.04,true,.035)
 }
 for(const row of [[1,8,3.9,4.6],[-1,14.4,3.3,4.8],[1,15,3.7,5.3],[-1,21,4.2,6],[-1,28.4,4.6,6],[-1,36.4,4.2,6.1]])gallery(...row)
 // Low tiled thresholds with columns and cloth over the river-facing doors.
 for(const [x,n] of [[5.99,5.48],[-6.37,11.76]]){
  const h=tread(n+.48)
  for(const sign of [-1,1]){
   const a=x+sign*1.54
   rod([a,n-.76,h-.05],[a,n-.76,h+1.74],.12)
   rod([a,n-.76,h+1.07],[a,n-.21,h+1.8],.073)
   lantern(a-sign*.33,n-.8,h+1.18,.137)
   for(let j=0;j<4;j++)stone(x+sign*(.5+j*.18),n-.41,h-.033,.18,1.22,.196,0x685853)
  }
  block(x,n-.44,h+1.67,4.27,1.25,.12,tile,-.22)
  for(let k=0;k<33;k++){
   const a=x+(k-16)*.13
   rod([a,n-1.08,h+1.57],[a,n+.19,h+1.84],.094,tile)
  }
  for(let k=-2;k<=2;k++)sheet(6,4,(u,v)=>[x+.383*(k+u-.5),n-.68+sin(9*u+v)*.035,h+1.56-v*(.43+.063*cos(6*u))],k%2?0x664537:0x836849)
 }
 // Break up the ramp between the lower arcade and the bend of the road.
 for(let j=0;j<34;j++){
  const n=12.1+j*.524,x=cx(n)-3.02,h=tread(n)
  for(let k=0;k<3;k++){
   const w=.48+random()*.3
   piece('leaf',x-.55*k,n,h-.016,w,.73,.27+random()*.43,0x494743,k)
   for(let a=0;a<7;a++)piece('leaf',x-.55*k+.23*sin(a),n+.23*cos(a),h+.11+random()*.21,.28,.39,.15,
    [0x51583b,0x414934,0x343d29][a%3],k+a,.49)
  }
 }
 // Lichen on the retaining wall. Keep the curb flush with each landing.
 for(let j=0;j<64;j++){
  const n=2.55+j*.591,x=cx(n)-2.19,h=tread(n)
  for(let k=0;k<Math.min(8,h/.25);k++){
   stone(x-.21,n+(k%2)*.28,h-k*.22-.09,.6,.58,.214,[0x706e68,0x686562,0x555451][j%3],random()*.06)
  }
  if(j%2)piece('leaf',x-.17,n,h+.04,.29,.55,.082,0x525136,j)
 }
 // Willow, with separate pendulous branchlets.
 for(let i=0;i<9;i++)piece('leaf',-5.5+sin(i)*.48,5.4+cos(i)*.5,.035,.86,.83,.37,0x42423b,i)
 const trunk=[[-5.48,5.4,-.09],[-5.16,5.34,1.8],[-5.38,5.14,2.45],[-5.22,5.23,3.13]]
 for(let i=1;i<trunk.length;i++)rod(trunk[i-1],trunk[i],.27-i*.047)
 for(let i=0;i<76;i++){
  const a=i*2.399,r=.48+random()*1.12
  const x=-5.2+r*cos(a),n=5.27+r*sin(a),h=2.92+random()*.9
  rod(trunk[3],[x,n,h],.016)
  const length=.57+random()*1.55
  const at=t=>[x+.23*cos(a)*sin(t*PI),n+.2*t,h-length*t]
  for(let j=0;j<7;j++){
   rod(at(j/7),at((j+1)/7),.008,0x4a4f29)
   piece('leaf',...at(j/7),.053,.044,.246,j%2?0x425633:0x757439,a,.32)
  }
 }
 // A covered fish-drying rack on the east side of the upper lane.
 for(const side of [-1,1]){
  const x=cx(52)+side*2.82,h=tread(52)
  for(const n of [50.6,53.4])rod([x,n,h],[x,n,h+2.1],.085)
  sheet(7,12,(u,v)=>[x+side*(u-.23)*1.37,50.47+v*3.04,h+1.52+.54*u-.08*sin(PI*u)+.02*cos(19*v)],side===1?0x836240:0x736853)
  lantern(x-side*.21,50.64,h+1.24,.126)
  for(let k=0;k<3;k++){
   const mid=x+side*.055,y=51+k*.85
   piece('pole',mid,y,h+.186,.48,.48,.38,0x9f6c42)
   for(let j=0;j<6;j++)piece('pole',mid,y,h+.05+j*.061,.49,.49,.026,0x5d4027)
   for(let j=0;j<18;j++){
    const a=j*.349
    rod([mid+.244*cos(a),y+.244*sin(a),h],[mid+.244*cos(a),y+.244*sin(a),h+.379],.012,0xc19251)
   }
   piece('pole',mid,y,h+.38,.426,.426,.009,0x372420)
  }
  if(side>0)for(let k=0;k<6;k++){
   const y=51+k*.38,t=h+.96+sin(4*k)*.079
   rod([x,y,t],[x,y,h+1.53],.007)
   piece('ball',x,y,t,.085,.136,.412,0xa58263,k,.22)
   piece('ball',x-.04,y+.014,t+.119,.018,.018,.018,0x2a2521)
   piece('ball',x+.014,y+.062,t,.049,.023,.331,0x504944,k,.22)
   piece('cone',x,y,t-.218,.13,.09,.13,oak,k)
  }
 }
 for(const n of [38.5,54.54,61.5,78]){
  const x=cx(n),h=tread(n)+3.06
  const at=u=>[x+u*3.82,n,h+.54*u*u]
  for(let j=-10;j<10;j++)rod(at(j/10),at((j+1)/10),.015)
  for(let i=-4;i<=4;i++){
   const a=i/5,b=.09+.015*sin(i*7)
   if((i+4)%3===1)lantern(x+a*3.82,n,h+.54*a*a-3.1*b,b)
   else sheet(6,6,(u,v)=>[x+a*3.82+.41*(u-.5)+.09*v,n+.04*sin(8*u+v),h+.54*a*a-v*(.45+.048*cos(9*u))],i%2?0x936947:0x785446)
  }
 }
 finish()
}
