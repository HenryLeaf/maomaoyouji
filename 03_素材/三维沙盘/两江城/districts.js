// 主街沿相邻街坊的等距分界线走。各坊独立按坡向、临水面和最长街边定屋向。
import {ground,islands,radius} from './basin.js'
import {wharf} from './streets.js'
const {abs,sin,cos,PI,hypot,floor,min,max,atan2}=Math
export const towers=[
  [[565,12,8,19],[330,-78,5,16],[415,248,5,14],[433,-317,4,13],[736,181,4,13],[722,-251,3,13]],
  [[-475,79,5,17],[-298,-160,4,13],[-539,-117,4,13],[-377,280,3,12]]
]
export const court=[188,165],market=[-501,173]
export const courtLevel=5.84
const woods=[[448,411,68,45],[308,-269,47,78],[693,92,50,90],[424,-158,41,58],[387,193,44,30],[534,-429,42,35]]
export function clearing(i,x,z){
  if(i===0){
    if(hypot(x-court[0],z-court[1])<39||x<court[0]&&abs(z-court[1])<12)return 'court'
    if(woods.some(([a,b,w,d])=>hypot((x-a)/w,(z-b)/d)<1))return 'woods'
    if(x>598&&x<671&&z>267&&z<296||x>452&&x<510&&z>102&&z<139)return 'lane'
  }else{
    if(wharf(x,z))return 'port'
    if(x> -556&&x< -465&&abs(z-market[1])<22)return 'market'
    if(x> -463&&x< -399&&z>51&&z<98)return 'lane'
  }
  if(abs(z)<25&&(i===0?x<89:x> -164)||abs(z+63)<8&&(i===0?x<84:x> -189))return 'quay'
  if(towers[i].some(([a,b,,w])=>hypot(x-a,z-b)<w*.5+9))return 'tower'
  return ''
}
function clip(polygon,x,z,a,b){
  const out=[]
  const d=p=>(p[0]-x)*a+(p[1]-z)*b
  for(let j=0;j<polygon.length;j++){
    const p=polygon[j],q=polygon[(j+1)%polygon.length],u=d(p),v=d(q)
    if(u<=0)out.push(p)
    if(u*v<0)out.push([p[0]+u/(u-v)*(q[0]-p[0]),p[1]+u/(u-v)*(q[1]-p[1])])
  }
  return out
}
function section(poly,z){
  let left=Infinity,right=-Infinity
  for(let j=0;j<poly.length;j++){
    const [x,a]=poly[j],[u,b]=poly[(j+1)%poly.length]
    if((z-a)*(z-b)>0||a===b)continue
    const p=x+(z-a)*(u-x)/(b-a)
    left=min(left,p);right=max(right,p)
  }
  return [left,right]
}
function slopeAt(i,x,z){
  return hypot(ground(i,x+3,z)-ground(i,x-3,z),ground(i,x,z+3)-ground(i,x,z-3))/6
}
export function parcels(i){
  const {x:cx,z:cz,homes:target}=islands[i]
  const sites=[],paths=[],centers=[],groves=[]
  let seed=30227+i
  function roll(){seed=seed*16807%2147483647;return seed/2147483647}
  const road=(a,b,w,steps=false)=>paths.push({a,b,w,steps})
  function plot(x,z,w,n,angle,j,k,score,shop=false,axis=angle,district=-1){
    const slope=slopeAt(i,x,z)
    sites.push({x,z,y:ground(i,x,z)+slope*2.2,slope,w,n,angle,j,k,score,shop,axis,district})
  }
  // 留住穿过老屋脊的板路、石阶巷和两家共用一面帆的原有店铺。
  if(i===0){
    // 贴院的七户也从全岛的宅数中分。背街再有一排，朝江一面不围死。
    const [cx,cz]=court
    for(const [m,[u,v,a,w,n]] of [
      [-9,-10.8,.16,6.4,1],[-.85,-11.4,0,7.15,2],[7.24,-11,-.29,6.2,1],
      [11.5,-2,-PI/2,6.1,3],[10.5,6.7,-2.15,6,1],[2,11,PI,6.85,2],[-7.5,11,PI+.11,8,1]
    ].entries()){
      plot(cx+u,cz+v,w,n,a,-50-m,0,-2)
      sites.at(-1).y=courtLevel
    }
    for(let k=0;k<17;k++){
      const a=k*.34+2.01,r=25+2*sin(k*1.6)
      plot(cx-r*sin(a),cz-r*cos(a),5.1+1.4*roll(),k%3+1,a+.12*cos(k),-80-k,0,-1)
    }
    road([141,cz],[cx,cz],3.8)
    for(let j=0;j<16;j++){
      const at=k=>[cx-18*sin(k*.34+2.01),cz-18*cos(k*.34+2.01)]
      road(at(j),at(j+1),2.8)
    }
    const ridge=[[610.547,281.725,8.35,1,.06838],[621.147,281.038,6,1,.0478],[631.747,280.71,6,2,.02],
      [642.35,280.68,6,3,-.01],[652.95,280.82,6,3,-.01],[663.55,280.99,6,3,-.01]]
    ridge.forEach(([x,z,w,n,a],k)=>plot(x,z,w,n,a,25,k+8,-1))
    road([598,287],[671,285],3)
    for(let k=-1;k<4;k++){
      const x=472.67+k*10.1,z=114.72+3*k
      for(const side of [0,1])plot(x,z+side*11,6+k%2,1+(k===2?1:0),side*PI-.27,8+side,k-4,-1)
    }
    road([454,114.8],[507,131],4.25,true)
  }else{
    for(const side of [-1,1])for(let j=0;j<8;j++){
      const z=market[1]+side*(14.68+sin(j)*.56)
      plot(-535+j*8.76,z,6.1+roll()*1.38,1+(j%3),side>0?PI:0,-90-j,side,-1,true)
    }
    road([-553,market[1]],[-454,market[1]],5)
    for(let k=-2;k<=2;k++)for(let side=0;side<2;side++){
      plot(-435.86+k*10.35,69.51+side*12.26+1.54*k,9,2+((k+side)%3===0?1:0),side*PI-.15,8+side,k-3,-1,true)
    }
    road([-464,71.4],[-398,81.4],5.7)
  }
  const dx=i?101:82,dz=i?74:85
  for(let j=-10;j<=10;j++)for(let k=-9;k<=9;k++){
    const x=cx+(k+(j%2)*.29+(roll()-.5)*.75)*dx,z=cz+(j+(roll()-.5)*.73)*dz
    if(radius(i,x,z)<1.8)centers.push([x,z])
  }
  for(const [id,[x,z]] of centers.entries()){
    if(radius(i,x,z)>1.34)continue
    let poly=[[x-160,z-160],[x+160,z-160],[x+160,z+160],[x-160,z+160]]
    for(const [u,v] of centers)if(hypot(x-u,z-v)<300)poly=clip(poly,(x+u)*.5,(z+v)*.5,u-x,v-z)
    let longest=0,along=0
    for(let k=0;k<poly.length;k++){
      const a=poly[k],b=poly[(k+1)%poly.length],len=hypot(b[0]-a[0],b[1]-a[1])
      if(len>longest){longest=len;along=atan2(a[1]-b[1],b[0]-a[0])}
      if(a[0]<b[0]&&len>1)road(a,b,len>57?4.5:2.6,true)
    }
    const sx=ground(i,x+6,z)-ground(i,x-6,z),sz=ground(i,x,z+6)-ground(i,x,z-6)
    let axis=i?(roll()<.52?along:atan2(z-cz,cx-x)+PI/2):hypot(sx,sz)>1.8&&roll()<.83?atan2(sx,sz):along
    axis+=.12*(roll()-.5)
    const C=cos(axis),S=sin(axis)
    const local=poly.map(([u,v])=>[(u-x)*C-(v-z)*S,(u-x)*S+(v-z)*C])
    const world=(u,v)=>[x+u*C+v*S,z-u*S+v*C]
    const low=min(...local.map(p=>p[1])),high=max(...local.map(p=>p[1]))
    const density=roll()*.56+(i?.09:.24)*min(2,hypot(sx,sz)/7)
    const pitch=i?19.4:18.3
    let row=0
    for(let y=low+5+roll()*3;y<high-4;y+=row%2?10.9:pitch-10.9){
      const sign=row%2?-1:1
      const [l1,r1]=section(local,y-3.5),[l2,r2]=section(local,y+3.5)
      const left=max(l1,l2)+1.98,right=min(r1,r2)-1.98
      const j=1000+id*36+row,cluster=roll()*.31+density
      let k=0
      if(sign===1&&y+5.45<high){
        const [a,b]=section(local,y+5.45)
        if(b-a>9)road(world(a,y+5.45),world(b,y+5.45),i?3.15:2.35,true)
      }
      row++
      for(let u=left+roll()*.8;u<right-5;){
        const w=min(right-u,(i?6.6:5.45)+roll()*(i?3.9:3.2))
        const [a,b]=world(u+w/2,y+(roll()-.5)*.68)
        u+=w+1.25+roll()*1.17+(roll()<.08?1.75:0)
        k++
        if(radius(i,a,b)>.977)continue
        const open=clearing(i,a,b)
        if(open){
          if(open==='woods')groves.push([a,b])
          continue
        }
        const slope=slopeAt(i,a,b)
        const n=1+floor(3*roll()**(i?1.06:1.47))
        const shop=i===1&&(radius(i,a,b)>.76||row%4<2||roll()<.3)
        const score=cluster+roll()*.64+slope*.2
        const face=axis+(sign<0?PI:0)+(roll()-.5)*.096
        // 同一地块向坡内或街前试移，商埠店门成组后退，留卸货坪。保留宅号与居民顺序。
        let best=Infinity,X=a,Z=b
        const setback=i&&shop&&radius(i,a,b)>.72?.38*(1+cos(u*.26)):0
        for(const t of [0,-.36,.31,-.66]){
          const x=a+t*sin(face),z=b+t*cos(face)
          if(t&&(clearing(i,x,z)||radius(i,x,z)>.977))continue
          const drop=abs(ground(i,x,z)-ground(i,x+sin(face)*3,z+cos(face)*3))
          const cost=drop+.025*abs(t+setback)+.08*abs(t+setback)*(i?1:0)
          if(cost<best){best=cost;X=x;Z=z}
        }
        plot(X,Z,w,n,face,j,k,score,shop,axis,id)
      }
    }
  }
  sites.sort((a,b)=>a.score-b.score)
  if(sites.length<target)throw Error('岛内可用宅地不足 '+sites.length)
  return {homes:sites.slice(0,target),gardens:sites.slice(target).map(s=>({...s,garden:true})),paths,groves}
}
