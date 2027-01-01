import {footings} from '../共同营造/坡基.js'
// 州府远景和街坊近景共用同一批房址。城区外形由地块决定。
import * as T from 'three'
import {PI,sin,cos,ground,shore,size} from './atlas.js'
import {shell} from './rooms.js'
import {lots,coreCount} from './guide.js'
import {box,put,beam,geo,local,scene,shape,seasonal,detail,outskirts,reseed,C,pick,rand,rnd,tint} from './parts.js'
import {grassMaterial,elm} from './land.js'

// 低面数黑瓦，屋脊微弯，山墙补到屋面下。相向两坡独立计算明暗。
function roof(){
 const p=[],f=[]
 for(const side of [-1,1])for(let j=0;j<=2;j++)for(let k=-2;k<=2;k++){
  const n=p.length/3
  p.push(k/4,(1-j/2)**1.44+.11*(k/2)**6,side*j/4)
  if(k>-2&&j)f.push(n-6,n-1,n,n,n-5,n-6)
 }
 return geo(p,f)
}
shape.ridge=roof()
shape.hut=new T.BoxGeometry()
shape.hamlet=shape.hut
shape.wood=new T.CylinderGeometry(.63,1,1,5)
shape.bough=new T.IcosahedronGeometry(1,0)
// 檐柱不能落在对面人家的门阶或过道上。
function clearPost(x,z){
 for(const p of lots.homes){
  const a=x-p.x,b=z-p.z
  if(Math.abs(a)>5||Math.abs(b)>5)continue
  const u=a*cos(p.angle)-b*sin(p.angle),v=a*sin(p.angle)+b*cos(p.angle)
  if(Math.abs(u)<.36&&Math.abs(Math.abs(v)-p.d*.5)<.91)return false
 }
 return true
}
function home({x,y,z,w,d,n,angle,row,side:alley},rural=false){
 const kind=Math.abs(Math.floor(5.7*x+13.1*z))%9
 const h=1.23*n+.17,rise=(kind===1?.54:kind===5?1.18:.87)+d*.06
 const color=pick([0xefe0c6,0xe4cda9,0xf7e5bd,0xd6c5a8,0xf0ddbf])
 const tile=pick([0x353c41,0x42464b,0x2c313b,0x394047])
 const timber=[0x60422c,0x634638,0x502d20][kind%3]
 local(x,y+.063,z,angle,()=>{
  const c=cos(angle),s=sin(angle)
  let cap=true
  footings(w,d,1,(u,v)=>ground(x+c*u+s*v,z-s*u+c*v)-y-.063,
   (...args)=>{if(cap)put(rural?'hamlet':'hut',...args);else box(...args);cap=false},0x867763)
  shell(w,d,h,1.212,color)
  put('gable',0,h,0,w,rise,d,color)
  put('ridge',0,h-.018,0,w+.75,rise,d+.98,tile)
  box(0,h-.055,0,w+.72,.105,d+.92,0x44382e)
  box(0,h+rise,0,w+.67,.068,.112,0x282e36)
  for(let j=1;j<n;j++)box(0,1.23*j,0,w+.28,.083,d+.32,tile)
  // 旧城街面三种常见做法。铺楼的檐下可走，背街人家只挑一段窗台。
  if(!rural&&row===0&&n>1&&kind<4){
   const f=d*.5
   box(0,1.233,f+.316,w+.17,.085,.739,timber)
   box(0,1.513,f+.625,w,.063,.052,timber)
   for(const j of [-2,-1,0,1,2]){
    box(j*w*.237,1.743,f+.618,.066,1.08,.067,timber)
    if(j!==0)put('light',j*w*.208,1.85,f+.013,.591,.402,.056,0xffc278)
   }
   box(0,2.305,f+.41,w+.39,.094,1.07,tile,0,.166)
   if(!alley)box(0,.864,f+.58,w*.94,.246,.04,[0x56736b,0xb7804b,0xdac697,0x954630][kind])
  }else if(!rural&&kind===7){
   for(const s of [-1,1])box(s*w*.51,.284,0,.144,.735,d+.28,0xa78b6a)
   for(const j of [-1,1])box(0,.82,j*(d/2+.171),w,.046,.422,tile,0,.17*j)
  }
  if(n>2&&kind%3===2)put('ridge',0,h-.61,0,w+.93,.472,d+1.17,tile)
  // 檐下留出回廊和低墙。墙随着各家的开间收放。
  if(rnd()<.53){
   const side=rnd()>.5?1:-1
   box(0,1.01,side*(d*.5+.43),w*.9,.082,1.04,tile,0,side*.13)
   for(const s of [-1,1]){
    const v=side*(d*.5+.76)
    for(const f of [.4,.32,.235]){
     const u=s*w*f
     if(!clearPost(x+cos(angle)*u+sin(angle)*v,z+cos(angle)*v-sin(angle)*u))continue
     box(u,.43,v,.095,1.04,.095,timber)
     break
    }
   }
  }
  for(const s of [-1,1]){
   box(s*w*.5,h*.49,0,.105,h,.106,timber)
   box(s*w*.5,.04,0,.068,.204,d,0x7d7263)
   for(const k of [-1,1])put('light',s*(w*.5+.008),.54,k*d*.253,.046,size.window[1],size.window[0],0xffd297)
  }
  const [dw,dh]=size.door,[ww,wh]=size.window
  for(const s of [-1,1]){
   const z=s*(d/2+.018)
   box(0,dh+.03,z,dw+.116,.056,.061,timber)
   for(let j=0;j<n;j++)for(const k of [-1,1]){
    const u=w*.31*k,v=.52+j*1.23
    put('light',u,v,z,ww,wh,.052,0xffc175)
   }
  }
  detail(()=>{
   for(const s of [-1,1]){
    const z=s*(d/2+.028)
    box(0,dh+.033,z,dw+.13,.066,.078,timber)
    box(0,-.054,s*(d/2+.11),dw+.21,.094,.25,0x827c6d)
    for(const k of [-1,1]){
     box(k*w*.49,h/2,z,.09,h,.091,timber)
     box(k*(dw+.04)*.5,dh*.5,z,.04,dh,.079,timber)
     for(let j=0;j<n;j++){
      const u=w*.31*k,v=.52+j*1.23
      box(u,v,z-s*.032,ww+.095,wh+.09,.064,timber)
      box(u,v,z+s*.025,.022,wh,.02,timber)
      box(u,v-wh*.55,z,ww+.084,.03,size.sill,timber)
     }
    }
   }
  })
 })
}
function tree(x,z,h){
 if(Math.hypot(x,z)<105||Math.hypot(x-385,z+142)<30){
  elm(x,z,h*.77,Math.hypot(x-385,z+142)<30);return
 }
 h*=.83
 const y=ground(x,z),key=rnd(),a=rand(0,2*PI)
 put('wood',x,y+h*.247,z,h*.024,h*.547,h*.024,0x604532)
 const hue=rand(.61,1.1)
 for(let k=0;k<4;k++){
  const u=a+k*2.4,r=h*(k?rand(.225,.42):.028),b=h*rand(.28,.4)
  const X=x+r*cos(u),Z=z+r*sin(u),Y=y+h*(k?rand(.557,.755):.82)
  beam([x,y+.367*h,z],[X,Y,Z],.083,0x634632,.095,true)
  const bud=rnd()
  seasonal(1,()=>{
   put('bough',X,Y,Z,b*1.18,b*.66,b,C(0).setRGB(hue,key,bud),u,.17,.04)
   put('bough',X-b*.45*cos(u),Y+b*.39,Z-b*.45*sin(u),b*.87,b*.59,b*.74,C(0).setRGB(hue*1.14,key,bud),-u,-.2)
  })
  seasonal(5,()=>beam([X,Y,Z],[X+b*.73*cos(u),Y+b*.48,Z+b*.73*sin(u)],.029,0x6a513e,.026,true))
 }
}
function streets(roads){
 const p=[],f=[],shade=[]
 // 沿堤的小路接回穿城的几条纵街，在旧渡东边接上原来的沿江路。
 const bank=[]
 for(let x=44;x<572;x+=2)bank.push([x,shore(x)-6.2+3.1*Math.max(0,1-(x-44)/39)])
 for(const {points,width} of [...roads,{points:bank,width:1.9}]){
  for(let i=0;i<points.length;i++){
   const [x,z]=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)]
   const angle=Math.atan2(b[0]-a[0],b[1]-a[1])
   for(const s of [-1,1]){
    const u=x+s*width*.5*cos(angle),v=z-s*width*.5*sin(angle)
    p.push(u,ground(u,v)+.041,v)
    shade.push(...tint(width>4?0xf0deba:0xdcc5a3,.92,1.07).toArray())
   }
   const m=p.length/3
   // 两列长棚之间保留正街和横巷，短巷在棚外止步。
   const market=width<3&&x>379&&x<392&&z< -132&&z> -154
   if(i&&!market)f.push(m-4,m-2,m-1,m-1,m-3,m-4)
  }
 }
 for(let i=-12;i<=12;i++){
  const x=385.5+i*.516
  if(Math.abs(i)<4)continue
  for(let j=-1;j<=1;j++){
   const z=-141.964+j*.38
   box(x,ground(x,z)+.028,z,.507,.042,.372,0xb7a68c,0,-.102)
  }
 }
 const surface=new T.Mesh(geo(p,f,shade),grassMaterial)
 surface.receiveShadow=true;scene.add(surface)
}
function courtyard({x,y,z,angle,tall,depth,steps}){
 // 正屋沿中轴抬高，围一方见天的草院。廊檐压低，留出四角。
 const wood=0x653e2a,ink=0x333840
 local(x,y,z,angle,()=>{
  box(0,.25-depth*.5,0,28,depth,24,0x99927a)
  box(0,.26,1,20,.028,16,0xbfb17b)
  function hall(u,v,w,d,floors,yaw){
   local(u,.25,v,yaw,()=>{
    let h=0
    for(let j=0;j<floors;j++){
     const a=w*(1-j*.14),b=d*(1-j*.14)
     if(j)box(0,h+.82,0,a,1.64,b,0xe8d9b7)
     else shell(a,b,1.64,1.53,0xe8d9b7,1.43,1.24)
     for(const side of [-1,1]){
      for(let k=-3;k<=3;k++){
       if(!j&&Math.abs(k)*a*.159<.833)continue
       const q=a*k*.159
       box(q,h+.8,side*(b*.5+.54),.125,1.62,.125,wood)
       if(k<3&&(j||Math.abs(q+a*.079)>1.13)){
        const x=q+a*.079,y=h+.87,z=side*(b*.5+.014)
        put('light',x,y,z,.706,.602,.044,0xffd097)
        detail(()=>{
         for(const sign of [-1,1]){
          box(x+.369*sign,y,z,.053,.706,.123,wood)
          box(x,y+sign*.322,z,.803,.057,.133,wood)
         }
         for(let s=-2;s<=2;s++)box(x+.12*s,y,z,.021,.608,.082,wood)
         for(const s of [-1,1])box(x,y+s*.161,z,.704,.023,.079,wood)
        })
       }
      }
      if(!j){
       for(const t of [-1,1])box(t*.77,.63,side*b*.5,.128,1.26,.16,wood)
       box(0,1.263,side*b*.5,1.85,.11,.17,wood)
      }
      box(0,h+1.37,side*b*.5,a,.152,.31,wood)
     }
     detail(()=>{for(const s of [-1,1]){
      for(let k=-13;k<=13;k++)box(k*(a+1.58)/26,h+1.405,s*(b*.5+.426),.054,.099,1.023,wood,0,.103*s)
      box(0,h+1.478,s*(b*.5+.92),a+1.988,.109,.12,0x895232)
      box(0,h+.12,s*(b*.5+.014),a,.206,.061,wood)
     }})
     box(0,h+1.52,0,a+1.9,.15,b+1.88,ink)
     put('ridge',0,h+1.57,0,a+2.19,2.05,b+2.2,ink)
     if(j===floors-1){
      put('gable',0,h+1.5,0,a,2.06,b,wood)
      box(0,h+3.66,0,a+2.36,.19,.2,ink)
     }
     h+=2.28
    }
   })
  }
  hall(0,-7.4,17.2,6.1,tall?4:2,0)
  for(const s of [-1,1]){
   hall(s*11.7,1.36,14,3.2,1,PI/2)
   hall(s*6.4,10,8,2.8,1,0)
  }
  // 门下石阶随地面升降，过长时顺墙折回。
  function tread(x,z,w,d,i){
   const height=depth-.035*i-.032
   box(x,.218-i*.035-height*.5,z,w,height,d,0x99927a)
   box(x,.234-i*.035,z,w,.032,d,0xaaa79a)
  }
  const run=Math.min(steps,12)
  for(let j=0;j<run;j++)tread(0,12.04+.104*j,3,.104,j)
  if(steps>run){
   tread(0,13.69,3,.92,run)
   for(const s of [-1,1])for(let j=1;j<=steps-run;j++)
    tread(s*(1.448+.104*j),13.69,.104,.92,run+j)
  }
  for(const s of [-1,1]){
   box(0,.29,s*2,2.5,.03,6,0xe0d6b2)
   box(s*5,.29,1,8,.034,1.5,0xe0d6b2)
  }
 })

}
export function buildWards(original){
 if(original!==coreCount)throw Error('旧渡街坊户数与全城图不一致')
 reseed(11851)
 outskirts(()=>{
  streets(lots.roads)
  for(const plot of lots.homes)home(plot)
  for(const plot of lots.villages)home(plot,true)
  for(const yard of lots.yards)courtyard(yard)
  for(const [x,z,h] of lots.courts){
   tree(x,z,h)
  }
 })
 return lots
}
