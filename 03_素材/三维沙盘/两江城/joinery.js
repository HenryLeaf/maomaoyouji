// 屋檐、窗扇和常用器物按门牌定样。走近才组装这一小圈宅子的细木作。
import {Group,Vector3} from 'three'
import {local,group,world,box,beam,post,part,finish,wood,dark,cream,stone,slate} from './model.js'
const {sin,cos,abs,PI,floor}=Math
const panels=[0x825035,0x57827b,0x71432a,0xaf5933,0x75503d,0x37676a]
const fabric=[0xc95436,0xefcd86,0x4b8582,0xb0b476,0xf6e3b8,0x46688a]
const plank=(...p)=>part('board',...p)
const cache=new Map(),cells=new Map(),last=new Vector3(Infinity,0,0)
const key=(x,z)=>x+','+z
export function address(island,site,height,rise,roof,door){
  const {x,z}=site,k=key(floor(x/16),floor(z/16))
  if(!cells.has(k))cells.set(k,[])
  cells.get(k).push({island,site,height,rise,roof,door,n:Math.round(abs(sin(37*x+19*z))*5003)})
}

function windowSeat(u,h,v,w,style,shop){
  const r=w/2,c=panels[style%6],open=style%4
  const pine=0xb17848
  box(u,h+.295,v,w,.59,.061,0x392420)
  // 向外开的窗扇各以自己的边框为轴。半掩时仍能看见里层细格。
  for(let j=0;j<7;j++)box(u+(j-3)*w*.13,h+.29,v+.035,.018,.524,.034,pine)
  for(const d of [.11,.404,.487])box(u,h+d,v+.05,w,.022,.026,pine)
  for(const k of [-1,1]){
    box(u+k*r,h+.29,v+.061,.06,.625,.076,dark)
    box(u,h+.29+k*.293,v+.065,w+.18,.071,.1,dark)
    if(!open&&k===1)continue
    local(u+k*r,h,v+.12,k*(open===3?1.08:open?.36:.8),()=>{
      const a=k*w*.186
      plank(a,.289,0,w*.364,.534,.036,c)
      for(let j=-2;j<=2;j++)box(a+j*w*.064,.293,.022,.015,.493,.023,wood)
      for(const d of [.06,.42])box(a,d,.04,w*.38,.044,.025,pine)
    })
    beam([u+k*r*.8,h-.204,v],[u+k*r*.8,h-.032,v+.31],.056,wood)
  }
  plank(u,h-.03,v+.183,w+.34,.078,.425,pine)
  if(!shop&&style%3!==0){
    const pot=u-r*.78
    post(pot,h+.01,v+.249,.092,.143,c)
    post(pot,h+.131,v+.249,.111,.039,c)
    for(let j=0;j<9;j++){
      const a=j*2.38
      part('crown',pot+.1*cos(a),h+.203+.058*sin(a*3),v+.246+.087*sin(a),.051,.091,.042,
        j%4?0x63884d:style%2?0xeab851:0xe88a78,a,.53)
    }
  }
}
function basket(x,y,z,n){
  for(let j=0;j<8;j++)post(x,y+j*.031,z,.145+j*.008,.032,j%2?0xc98646:0xe5b66b)
  post(x,y+.247,z,.181,.003,0x67462c)
  for(let j=0;j<12;j++){
    const a=j*PI/6
    beam([x+.143*sin(a),y,z+.143*cos(a)],[x+.2*sin(a),y+.248,z+.2*cos(a)],.012,wood)
  }
  if(n%2)for(let j=0;j<6;j++)part('dot',x+.081*sin(j*1.8),y+.241,z+.078*cos(j*1.8),.043,.054,.047,0xc68b44)
}
function porch({door,n,site:{w,shop},island}){
  const color=panels[n%6],span=w*.5
  const u=door>0?-span*.44:span*.45
  if(island<2){
    for(let j=-2;j<=2;j++)plank(door+j*.078,.283,2.603,.076,.537,.027,color)
    for(const h of [.065,.48,.64])box(door,h,2.626,.461,.046,.034,dark)
    for(const k of [-1,1]){
      box(door+k*.216,.278,2.627,.025,.49,.024,wood)
      for(const h of [.065,.48])part('dot',door+k*.166,h,2.65,.014,.014,.012,0xefb155)
    }
    part('rim',door+.136,.388,2.657,.048,.048,.048,0xd8a455)
    plank(door,.018,2.746,.91,.04,.32,0xb87c4a)
    if(!shop)windowSeat(u,.37,2.545,1.12+.13*(n%4),n,false)
  }
  for(const k of [-1,1]){
    const p=k*(span-.16)
    plank(p,.78,2.544,.116,1.56,.106,wood)
    box(p,.118,2.55,.159,.236,.15,stone)
    beam([p,.92,2.581],[p,1.25,3.019],.068,wood)
  }
  if(!shop&&n%5===2&&island<2){
    const t=door>0?-1:1
    plank(t*(span-.65),.102,2.87,.76,.202,.62,wood)
    basket(t*(span-.65),.203,2.87,n)
  }
  if(!shop&&n%6===1&&island<2){
    for(let k=0;k<3;k++)box(u,.268-.087*k,2.922+.186*k,.706,.095,.208,wood)
  }
}
function eaves({height:h,rise,roof,site:{w},n}){
  const half=(w+.71)/2
  // 仰头看时能分出椽头、额枋、檐下挑梁，筒瓦跟四角一同上翘。
  for(const k of [-1,1]){
    plank(0,h-.046,k*2.53,w+.16,.141,.179,dark)
    for(const a of [-1,1]){
      const u=a*(half-.58)
      box(u,h-.145,k*2.659,.183,.107,.411,wood)
      box(u,h-.071,k*2.685,.384,.086,.56,0x9c5b34)
      beam([u,h-.364,k*2.55],[u,h-.104,k*2.863],.074,dark)
    }
    const count=Math.ceil(w/.32)
    for(let j=0;j<=count;j++){
      const f=2*j/count-1,y=h+rise*.24*f**4
      const u=f*half
      box(u,y-.049,k*2.785,.105,.087,.54,j%4?wood:dark,0,k*.13)
      part('post',u,y+.003,k*3.012,.062,.181,.062,roof,0,PI/2)
    }
    for(let j=0;j<count;j++){
      const p=i=>[half*(2*i/count-1),h-.014+rise*.24*(2*i/count-1)**4,k*3.032]
      beam(p(j),p(j+1),.077,slate,.047)
    }
  }
  box(0,h+rise+.035,0,w*.61,.113,.196,roof)
  for(const k of [-1,1]){
    const x=k*w*.296
    part('post',x,h+rise+.062,0,.111,.229,.111,slate,PI/2,0,PI/2)
    part('dot',x,h+rise+.156,0,.091,.071,.091,n%4?roof:wood)
  }
}
function upper({site:{w,n:floors,shop},height,n,roof}){
  for(let level=1;level<floors;level++){
    const h=height-(floors-level)*1.6
    const u=(n%2?1:-1)*w*.201
    plank(0,h+.026,2.739,w+.36,.114,.093,dark)
    if((n+level)%3!==2){
      windowSeat(u,h+.39,2.546,1.39,n+level,shop)
      plank(u,h+1.196,2.695,1.944,.08,.649,roof,0,.136)
    }
    if(level!==1)continue
    const a=-u
    if(n%4===0){
      // 晒物在二层，给楼下挑货的通路留出高度。
      for(const k of [-1,1])beam([a+k*1.12,h+1.19,2.52],[a+k*1.12,h+1.26,3.42],.045,wood)
      for(let j=0;j<11;j++){
        const end=i=>[a+i*.202-1.11,h+1.26-.145*sin(PI*i/11),3.37]
        beam(end(j),end(j+1),.019,dark)
        if(j===0||j===10||j%4===0)continue
        const [x,y,z]=end(j)
        const len=.4+.13*sin(n+j)
        plank(x,y-len/2,z,.184,len,.026,fabric[(j+n)%6],.108*cos(j),.066)
        box(x,y-len+.053,z+.035,.174,.018,.021,cream)
      }
    }else if(n%4===1||shop){
      plank(a,h+.023,2.914,2.34,.142,.887,wood)
      for(let j=-4;j<=4;j++)box(a+j*.267,h+.253,3.324,.039,.407,.043,j%2?wood:dark)
      box(a,h+.473,3.327,2.316,.066,.079,dark)
      for(const k of [-1,1])beam([a+k*.982,h-.508,2.534],[a+k*.982,h-.049,3.278],.118,dark)
      if(n%2)basket(a,h+.094,2.995,n)
      else for(let j=0;j<4;j++)plank(a-.87+j*.37,h+.176,3,.364,.16,.5,j%2?0xa3693c:0xce9154)
    }
  }
}
export function updateHomes(eye){
  if(last.distanceToSquared(eye)<1.3)return false
  last.copy(eye)
  let changed=false
  for(const [a,node] of cache){
    if(eye.distanceToSquared(node.position)<34**2)continue
    world.remove(node)
    for(const m of node.children)m.dispose()
    cache.delete(a)
    changed=true
  }
  if(eye.y>195)return changed
  const cx=floor(eye.x/16),cz=floor(eye.z/16)
  for(let i=cx-2;i<=cx+2;i++)for(let j=cz-2;j<=cz+2;j++){
    for(const a of cells.get(key(i,j))??[]){
      if(cache.has(a))continue
      const {x,y,z,angle}=a.site
      if((eye.x-x)**2+(eye.z-z)**2+(eye.y-y)**2>25**2)continue
      const node=new Group()
      node.name='joinery'
      node.position.set(x,y+.26,z)
      node.rotation.y=angle
      group(node,()=>{
        porch(a);eaves(a);upper(a)
      })
      world.add(node)
      cache.set(a,node)
      changed=true
    }
  }
  if(changed)finish()
  return changed
}
