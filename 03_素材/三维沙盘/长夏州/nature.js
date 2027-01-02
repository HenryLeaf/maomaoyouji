import {random} from './map.js'
import {lake,mill,bend,armX,arms,approach,shoreAt,clearRiver,halfWidth,terrace} from './waterways.js'
const {sin,cos,abs,PI}=Math
export const canopies=[]
export function floodplain(work,plan){
 const r=random(43907),green=[0x317259,0x4e8a50,0x72ab4c,0x719b38,0x95ba48]
 const {put,beam,box}=terrace(work,lake)
 // 老树不种在溪里。干在外弯，枝斜跨溪心，垂下的叶梢要让开船。
 canopies.length=0
 for(let i=0;i<20;i++){
  const z=-43+i*3.11,side=i%2?-1:1
  const at=bend(z),x=at+side*(3.82+r()*.57),h=3.7+r()*1.66
  if(shoreAt(lake[0]+x,lake[1]+z)<.88)continue
  plan.reserve({x:x+lake[0],z:z+lake[1],r:.28,w:.33,d:.33,yaw:0})
  beam([x,.51,z],[x-side*.59,h*.49,z],.49,0x5d4733)
  for(let k=-1;k<=1;k++){
   const u=at+side*(.42+abs(k)*1.56),v=z+k*2.28,y=h-.44*r()
   beam([x-side*.59,h*.49,z],[u,y,v],.25,0x665039)
   canopies.push([u,y,v])
   put('leaf',u,y,v,6,2.85,5.3,green[i%3],i*.41)
   for(let j=0;j<7;j++){
    const a=j*2.4,q=1.47+r()
    put('leaf',u+cos(a)*q,y+.14+r(),v+sin(a)*q,3.23,1.95,2.86,green[1+Math.floor(r()*4)],a)
    const X=u+2.1*sin(a),Z=v+1.84*cos(a)
    if(abs(X-bend(Z))<1.63)continue
    const len=.84+r()*(y-1.32)
    beam([X,y,Z],[X+.12,y-len,Z],.037,0x4f712a)
    for(let n=0;n<5;n++)put('leaf',X+.024*n,y-len*(n+.5)/5,Z,.21,len*.36,.14,green[2+n%3],a,.1)
   }
  }
 }
 // 旧菜畦有瓜藤，田埂外只剩野穗与草，没有大排等距粮田。
 for(let j=0;j<1750;j++){
  const x=-41+78*(r()-.5),z=60+72*(r()-.5)
  if(abs(x+40.3)<1.32||abs(z-59-.23*(x+40))<.72)continue
  const s=r()*.45+.14
  put('leaf',x,.55+s*.29,z,s*1.42,s,s*.89,j%3?0x91b643:0xbdc664,j)
  if(j%13===0)put('leaf',x,.64+s,z,.066,.122,.05,j%2?0xfff2a9:0xffdb6c,j)
 }
 for(let i=0;i<41;i++){
  const x=-40+i*.23,z=58-i*.045+.25*sin(i/4)
  put('leaf',x,.635,z,.54,.23,.49,green[i%4],i)
  if(i%8===1)put('round',x,.723,z+.26,.44,.33,.43,0xe2a451)
 }
 for(let i=-14;i<23;i++)box(-40+i,.554,59+i*.23,1.1,.011,.68,0xd1bb79,-.224)
 // 纸坊晒纸道旁一小片竹，水路行远以后仍能看见不齐的树梢。
 for(let i=0;i<119;i++){
  const x=mill[0]+11+5*r(),z=-55+4*r(),h=2+3*r()
  work.beam([x,.51,z],[x+.19,h,z],.053,0x537142)
  work.put('leaf',x+.17,h,z,.85,1.21,.925,green[i%4],i)
 }
 function tree(x,z,h){
  if(shoreAt(x,z)<1.14||plan.near(x,z,.66))return
  plan.reserve({x,z,r:.28,w:.17,d:.17,yaw:0})
  work.put('post',x,.55+h*.32,z,.066*h,h*.65,.066*h,0x674532)
  work.put('leaf',x,h*.71,z,.85*h,h*.69,.87*h,green[Math.floor(3*r())],r()*6)
  work.put('leaf',x+.16*h,h*.96,z,.64*h,h*.43,.68*h,green[2+Math.floor(3*r())],x*2.4)
 }

 for(let x=-630;x<2510;x+=1.9+r()*4){
  if(x>-72&&x<24||abs(x-mill[0]-20)<35)continue
  for(let s of [-1,1])tree(x,clearRiver(x)+s*(halfWidth(x)+1.43+r()**2*53),2.9+4*r())
 }
 for(const a of arms)for(let z=-a.n;z<a.s;z+=3.21)tree(armX(a,z)+(r()>.5?1:-1)*(a.w+1.55),z,2.7+r()*3)
 for(let z=15;z<lake[1]-74;z+=1.66){
  const s=r()<.5?1:-1
  tree(approach(z)+s*(10.7+65*r()**3),z,3.3+4*r())
 }
 for(let i=0;i<670;i++){
  const x=r()*3040-580,z=r()*2600-520
  if(z>lake[1]-100&&abs(x-lake[0])<99||z<40&&z>-70&&(abs(x)<84||abs(x-mill[0])<65))continue
  for(let j=0;j<9;j++)tree(x+r()*23,z+r()*14,3+r()*4)
 }
 // 旧树周围没有推平重排。屋背空地自生阔叶树，中间留路。
 for(const [i,a] of arms.entries()){
  for(let j=0;j<37;j++)tree(a.x+(i%2?27:-34)+r()*24-12,(i%2?54:-72)+r()*22-11,3.5+r()*5.6)
 }
 for(let j=0;j<10300;j++){
  const x=r()*1060-530,z=r()*390-195
  if(x>-70&&x<17&&z<24&&z>-64)continue
  if(sin(x/24)+.82*cos(z/15)+.63*sin(.13*x+.16*z)<-.4)continue
  tree(x,z,2.3+r()*3.9)
 }
 for(let j=0;j<1640;j++){
  const x=r()*342-171,z=-34-r()*145
  if(x<4||x>47||z<-57)tree(x+mill[0],z,2.2+3.3*r())
 }
 for(let j=0;j<2340;j++){
  const x=r()*306-103,z=r()*393-279
  if(z<-62||x>110)tree(x+lake[0],z+lake[1],2.4+4.6*r())
 }
 // 溪畔野草与退水后的砾石，只在浅岸露头。树根从岸边探出来。
 for(let i=0;i<1460;i++){
  const z=r()*54-41,x=bend(z)+(r()<.5?1:-1)*(2.18+r()*2.14)
  const d=shoreAt(x+lake[0],z+lake[1])
  if(d<-.1)continue
  const y=Math.min(.55,.69*d),grow=d>.12&&r()<.72
  put('leaf',x,y+(grow?.067:-.021),z,grow?.085:.37,grow?.28:.21,grow?.09:.266,grow?green[i%5]:0x91926f,i,.17)
 }
 // 梅爪埠是一整块青石。深浅相叠的梅花印只占石头靠水的一头。
 work.box(-40,.485,-14.08,2.31,.154,2.33,0x768584)
 for(let i=0;i<56;i++){
  const x=-40+.9*sin(i*2.24)*r(),z=-14.31+.71*cos(i*1.47)*r()
  work.put('disk',x,.5628,z,.061,1,.056,i%2?0x526064:0x637474)
  for(let k=-1.5;k<2;k++)work.put('disk',x+.021*k,.5629,z-.041+.008*k*k,.018,1,.022,0x445a60)
 }
}
