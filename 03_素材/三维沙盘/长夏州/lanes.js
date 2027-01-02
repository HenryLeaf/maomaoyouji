import {random,bank as B,shore,blocks,creek,river} from './map.js'
import {PI,sin,cos,abs,oak,stone,timber,tile} from './craft.js'
// 这里的另一个种子不动水路、住宅位置、已有住户。
export function neighbours({box,beam,ball,put},homes,cat){
 const r=random(3205)
 const safe=(x,z,c=.19)=>shore(x,z)>1&&!blocks.some(b=>abs(b.x-x)<b.w+c&&abs(b.z-z)<b.d+c)
 const coats=['ginger','snow','tux','grey','honey','chestnut','saddle','patches','socks','blue','brown','tortie']
 function garden(x,z,n){
  for(let j=0;j<n;j++){
   const a=j*2.4,d=.047*Math.sqrt(j),h=.083+.168*r()
   put('leaf',x+cos(a)*d,B+h*.41,z+sin(a)*d,.062,h,.094,j%2?0x80ac57:0x438060,a,.61)
   if(j%4===1)put('leaf',x+cos(a)*d,B+h*.85,z+sin(a)*d,.06,.057,.063,j%3?0xffda81:0xfff0d8)
  }
 }
 function trail(coords,width){
  for(let j=1;j<coords.length;j++){
   const [x,z]=coords[j-1],[a,b]=coords[j],ang=Math.atan2(a-x,b-z)
   const l=Math.hypot(a-x,b-z),n=Math.ceil(l/.37)
   for(let k=0;k<n;k++){
    const t=(k+.5)/n,X=x+(a-x)*t,Z=z+(b-z)*t
    if(!safe(X,Z,.04))continue
    box(X,B+.004,Z,width*(.83+.18*r()),.018,l/n-.012,[0xc7bda2,0xb2afa1,0xceba94,0xd3c9ad][k%4],ang+r()*.06)
    if(r()<.39){
     const d=(r()>.5?1:-1)*(width*.5+.15),u=X+cos(ang)*d,v=Z-sin(ang)*d
     if(safe(u,v))garden(u,v,5)
    }
   }
  }
 }
 // 沿柳根有深浅不同的旧水痕。最后一处已经在低枝下面。
 for(const [x,z] of [[-44.26,-12.56],[-42.3,-12.49],[-39.21,-12.33],[-37.21,-12.42],[-35.64,-11.91],[-35.35,-10.06],[-35.35,-8.11]]){
  put('leaf',x,.597,z,.25,.172,.23,stone)
  garden(x-.14,z,9)
 }
 // 背窗的小路绕竹根，过一口很浅的水钵再回到青帘。
 trail(bambooRoute,.71)
 for(let i=0;i<4;i++){
  const x=15.4+i*.22
  box(x,.591,29.35,.189,.091,.244,0x577b79)
  box(x,.604,30.75,.194,.111,.236,0x945c39)
 }
 for(const [x,z] of [[15.14,27.62],[15.89,25.53],[16.93,24.26],[17.31,22.28]]){
  for(let k=0;k<3;k++)put('post',x+k*.092,.728-.04*k,z,.06,.378-.074*k,.06,0x506a3c)
  beam([x-.04,.742,z],[x+.28,.742,z],.033,oak)
 }
 trail([[15.68,30],[15.68,31.75],[16.87,32.43],[17.52,34.2],[16.45,36.6],[17.69,39.1],[18.67,39.42]],.59)
 trail([[24,-41.7],[24,-43.4],[26,-45.6],[30,-46.4],[34,-46.5],[35,-43],[34,-40]],.79)
 trail(willowRoute.slice(1),.78)

 trail([[46,35],[48.6,34.7],[49,33.93]],.55)
 for(const [x,z] of [[16.37,29.23],[16.04,32.28],[23.46,-41.97],[-36.21,-8.36],[-40.75,-12.27],[-45.65,-11.12]]){
  put('bud',x,B+.081,z,.368,.162,.368,0x426675)
  put('post',x,B+.16,z,.323,.012,.323,0x74aeb0)
  for(let j=0;j<3;j++)put('disk',x+.074*cos(j*2.1),B+.168+j*.001,z+.065*sin(j*2.1),.12,1,.109,0x75ac53)
  garden(x-.19,z-.16,11)
  blocks.push({x,z,w:.19,d:.19})
 }
 for(const [i,a] of homes.entries()){
  const {x,z,w,d,h,part,yaw,studio}=a,f=d/2
  if(studio)continue
  const paper=z<-33,inlet=!paper&&x<20
  const cloth=paper?0xfff0c9:inlet?[0xd6954e,0x215664,0x913529][i%3]:[0x82aa77,0x247177,0x88a194][i%3]
  const side=i%2?1:-1
  if(inlet){
   // 埠头深檐、临街晒架与褪色布，下层留给过巷的风。
   part(0,.19,0,w+.032,.165,d+.053,i%3?0x738385:0x466465)
   if(i%3!==0){
    part(side*w*.29,.843,f+.143,.85,.054,.383,tile,.21)
    for(let j=0;j<5;j++)part(side*w*.29+j*.14-.28,.742,f+.315,.132,.166+(j%2)*.021,.012,cloth)
   }
   if(a.tall){
    part(0,1.19,f+.117,w+.15,.053,.39,oak)
    part(0,1.42,f+.28,w+.12,.046,.044,timber)
    for(let j=-4;j<=4;j++)part(j*w*.12,1.291,f+.28,.036,.264,.036,timber)
   }
  }else if(paper){
   for(const s of [-1,1]){
    part(s*(w/2-.144),.54,f+.18,.048,1.08,.048,timber)
    part(s*.82,.746,f+.182,.504,.46,.01,cloth,.04)
   }
   part(0,1.01,f+.18,w,.062,.06,oak)
  }else{
   part(side*(w/2-.19),.53,f+.17,.07,1.06,.07,timber)
   for(let k=0;k<5;k++)part(side*(w/2-.18),.336+k*.087,f+.21,.32,.035,.02,oak)
   for(let k=0;k<5;k++)part(-side*w*.28,.94-k*.041,f+.15,.59,.032,.052,cloth)
  }
  const X=x+cos(yaw)*side*w*.32+sin(yaw)*(f+.49),Z=z-sin(yaw)*side*w*.32+cos(yaw)*(f+.49)
  if(!safe(X,Z)||abs(Z+12)<.96||abs(X-68.5)<.9||abs(X+40)<.8)continue
  if(i%4===2)garden(X,Z,14)
  if(i%5===0){
   const c=cat(X,B,Z,coats[(i*7)%12],['loaf','sit','sleep','stand'][i%4],.71+r()*.33,yaw+r()*.83-.46)
   c.scale.z*=.92+.2*r()
   c.userData.porch=true
  }
 }
 // 廊下的旧竹帘长短不一，有的收起一半。柱间留出看水的缺口。
 for(let j=0;j<10;j++){
  const x=-60.2+1.6*j
  for(let k=0;k<7;k++)box(x-.7+k*.222,.652,-12,.007,.006,1.31,0x875137)
  if(j===2||j===6||j===8||!j){
   const n=4+(j%3)*2
   for(let i=0;i<n;i++)box(x,1.553-.057*i,-12.54,1.37,.05,.018,i%3?0xc9934f:0xdab575)
   for(const s of [-1,1])box(x+.5*s,1.582-n*.028,-12.527,.021,.057*n,.016,0x5c372a)
  }
  if(j%3===0)garden(x+.39,-11.15,10)
 }
 for(let j=0;j<4;j++){
  const z=18+j*16
  const x=j===3?48.48:48.29
  if(safe(x,z-.82))cat(x,B,z-.82,coats[2*j],j%2?'sit':'sleep',.75,2.18)
  garden(x,z+.91,14)
 }
 // 小叶和石子贴水际，不遮主航道。到不了水线的根不悬空。
 for(let j=0;j<1460;j++){
  const x=-73+r()*150,z=river(x)+(j%2?-1:1)*(14+.68*r())
  const d=shore(x,z)
  if(d<.02||d>.7||abs(x)<1.22)continue
  const y=d*.69
  put('leaf',x,y-.04,z,.25+r()*.26,.22,.323,j%2?0xbcae8e:0x998e79,j)
  if(j%3===0)put('leaf',x,y+.086,z,.073,.326,.091,0x919c4f,j,.17)
 }
}

// 岔口各有一种用途。收帆晒网、檐下接水、晒纸分开占地方。
export function corners({box,put,beam,ball}){
 const r=random(8337)
 for(const [x,z,c] of [[16.28,31.1,0x347872],[-39.11,-12.57,0xb75230],[-44,-11.15,0xbb893d],[-34.1,9.87,0x47786e],[47.35,35.65,0xa8413b],[47.54,17.06,0x316970],[23.28,-43.13,0xdfb966],[67.44,33.21,0x26506d]]){
  if(shore(x,z)<.85)continue
  for(const side of [-1,1])box(x+.24*side,B+.49,z,.036,.98,.041,timber)
  box(x,B+.976,z,.68,.037,.059,oak)
  for(let j=0;j<5;j++){
   box(x-.176+.088*j,B+.78,z,.085,.37-.06*r(),.017,c,.04)
   box(x-.176+.088*j,B+.672,z-.006,.085,.024,.022,0xffe5a2,.04)
  }
  blocks.push({x,z,w:.29,d:.091})
  for(let j=0;j<3;j++){
   const u=x-.22+.21*j
   put('bud',u,B+.087,z+.077,.187,.17,.187,0x985a34)
   for(let k=0;k<5;k++)put('leaf',u+.07*cos(k*2),B+.227,z+.081+.076*sin(k*2),.063,.19,.062,k%2?0x7c9d4a:0x59813b,k,0,.64)
   ball(u,B+.296,z+.06,.073,.055,.063,0xffcf90)
  }
 }
 // 柳窝以外的浅滩。弧地上的石缝里存着一汪小水。
 for(let j=0;j<230;j++){
  const a=j*2.4,radius=2.69+r()*.68
  const x=-32+radius*cos(a),z=9.2+radius*sin(a),h=shore(x,z)
  if(z<9||h<.06||h>1)continue
  put('leaf',x,Math.min(B,h*.69),z,.21,.153,.3,j%2?0x807c69:0xa39d81,a)
 }
 // 桥头藤架下的折径，抬头看漏下来的日头。
 for(const [x,z,n] of [[-40,-5.87,3],[46,48,4],[24,-43.62,2],[15.64,27.1,2]]){
  const W=x===-40?.84:.61
  for(let i=0;i<n;i++){
   const Z=z+i*.52
   for(const a of [-1,1]){
    box(x+a*W,B+.556,Z,.047,1.12,.05,timber)
    blocks.push({x:x+a*W,z:Z,w:.085,d:.085})
    if(i===0)box(x+a*W,B+1.106,z+(n-1)*.26,.058,.052,n*.52,oak)
   }
   box(x,B+1.152,Z,2*W+.27,.039,.051,oak)
   for(let k=0;k<14;k++){
    const X=x+W*(r()*2-1)
    put('leaf',X,B+1.185+r()*.056,Z+.4*r()-.2,.38,.092,.25,k%3?0x578755:0x81ac44,r()*PI,.26)
    if(k===4)put('leaf',X,B+1.074,Z,.079,.172,.065,0xf7e586,0,.14)
   }
  }
 }
}

// 只为这条埠头小路记下弯。可见石板和复走采样从同一条折线取点。
export const willowRoute=[[-46,-12],[-45,-12],[-43.45,-12],[-40,-11.68],[-38.1,-11.91],[-36.2,-11.87],[-35.76,-11.29],[-35.76,-9.24],[-35.76,-8.57],[-35.75,-7.24]]
export const bambooRoute=[[16.43,30],[15.68,30],[15.47,28.55],[15.64,27.53],[16.15,26],[17,25],[18.14,22],[18.04,16],[16.8,13],[14.6,12],[10,13.55],[.5,14.8]]
