import {ground,bank,creek,random,contour} from './land.js'
import {T,scene,abs,plate,block,tree,homes,cat,wood,box,oval,cup,lamp,PI,sin,cos,max,min,r,season} from './craft.js'
const stone=0xa09b87
export function paths(){
 // The hollows below the north slope shelter bamboo on both sides of a footpath.
 for(let j=0;j<310;j++){
  const d=145+j*.18,x=-65-12*sin(d*.05),z=bank(x)-d
  const y=ground(x,z)
  plate(x,y+.046,z,.84,.31,j%5?0x8a8776:stone,.18)
  if(j%6===0){
   const u=x+(j%12?1:-1)*(1.17+.72*(1+sin(j*6.7))),v=bank(u)-d
   for(let i=0;i<3;i++){
    const a=u+.28*sin(i*4+j),b=v+.28*cos(i*4+j),h=3.4+1.25*sin(i+j*.47),l=ground(a,b)
    box(a,l+h/2,b,.056,h,.056,0x748153)
    oval(a,l+h,b,.78,1.5,.93,i%2?0x37583e:0x557443,0,0,.29)
   }
  }
 }

 // Stone lanes follow the shoulder. The three uphill stairs are left free of houses.
 for(const u of [0,-40,65]){
  for(let i=0;i<1050;i++){
   const d=i*.189+1.6,z=bank(u)-d,x=u+sin(d*.101)*.88
   if(!u&&d<16.49)continue
   const y=ground(x,z)
   if(y<.4)continue
   plate(x,y+.068,z,1.23,.192,i%3?stone:0x948f80,.24,u===0)
   if(i%9===0)for(const s of [-1,1])box(x+s*.679,y+.062,z,.12,.199,.187,0x847765)
  }
 }
 // The market and the sunny ground sit on stone benches cut into the slope.
 for(const [z,w] of [[-26,13],[-36,14],[-44,4]]){
  for(let i=-w;i<=w;i++)for(let j=-3;j<=3;j++){
   const x=i*.93,u=z+j*.48
   plate(x,ground(x,u)+.043,u,.924,.471,(i+j)%3?0xaaa38e:0x959480,.18)
  }
 }
 for(let j=0;j<36;j++){
  for(let i=-187;i<110;i++){
   const z=contour(i,j)
   if(abs(i-creek(-z))<3||abs(i)<17&&z>-50||abs(i)<1.3||ground(i,z)<.5)continue
   const slope=(ground(i+.51,z)-ground(i-.51,z))
   if(abs(slope)<.55)box(i,ground(i,z)-.035,z,1.08,.174,.83,0x9f9982,0,.15,Math.atan(slope))
  }
 }
 // Groves are sparse at the water, thick in the gaps left by gullies.
 for(let i=0;i<5500;i++){
  const x=r()*310-196,z=bank(x)-r()*128,y=ground(x,z)
  if(abs(x)<16||abs(x+40)<1.8||abs(x-65)<1.8||abs(x-creek(-z))<1.7||y<.95)continue
  if(homes.some(h=>h.half&&abs(x-h.x)<h.half[0]+.42&&abs(z-h.z)<h.half[1]+.42))continue
  if(i%5===1)tree(x,y-.12,z,2+r()*3.1)
  else oval(x,y+.26,z,1.2+r(),1+r(),1.1+r(),i%3?0x638449:0x889942)
 }
 for(const [x,z,h] of [[-12,-25,5],[-9,-17,3],[13.5,-27,5.1],[-11,-34,5.5],[-12,-40,3.6],[6,-36,5.5],[14,-38,3.1],[3,-26,2.9],[-14,-12,6.2],[10.3,-8.3,3.7],[5.9,-8.5,4.4],[-14,-6,3.6],[-4.8,-1.85,3.64],[-13,-93,6]]){
  tree(x,ground(x,z)-.091,z,h,x===6)
  block(x,z,h*.058,h*.058)
 }
 for(let s of [-1,1]){
  for(let i=0;i<144;i++){
   const x=s*(8+r()*7),z=-(13+r()*38),y=ground(x,z)
   if(abs(z+26)<1.8||abs(z+36)<2.21||abs(z+44)<2)continue
   oval(x,y+.12,z,1.42,.84,1.16,i%2?0x557840:0x6e934c)
   if(i%3===0)oval(x,y+.5,z,.29,.2,.23,0xe0bb87)
  }
 }
 // Low ledges give a wider range of views along the street.
 for(let j=0;j<38;j++){
  const x=5.42+j*.224,z=-7.53-.11*cos(j)
  oval(x,1.19,z,.3,.26,.32,j%3?0x567745:0x789557)
  if(j%2)oval(x,1.31,z,.078,.073,.084,0xf8dd97)
 }
 for(const x of [-8.52,4.11,8.86]){
  box(x,1.54,-5.51,.028,.72,.026,0x59372d)
  cup(x,1.199,-5.56,.17,.161,.17,0x477773)
  for(let i=0;i<7;i++)oval(x+.065*sin(i),1.34,-5.56+.065*cos(i),.067,.31,.052,0x64804b,i,1.06)
 }
 for(const x of [-4.58,1.02,4.23,6.22,9.18,11.42]){
  lamp(x,2.09,-2.23)
  box(x,2.259,-2.23,.019,.14,.019,wood)
 }
 // Eave walk. From the lane up to the bridge over the passage.
 for(let j=0;j<23;j++){
  const z=-9.06+j*.23,h=1.2+j*.092
  plate(-4.921,h,z,.408,.225,0x827567,.095)
  if(j%4===0)box(-4.921,(h+1.09)/2,z,.097,h-1.09,.12,wood)
 }
 box(-4.921,2.117,-6.528,.212,.094,5.47,wood,0,-.381)
 for(let i=-36;i<=10;i++)plate(i*.142,3.236,-4,.146,.47,0x90623d,.06,false)
 const roaming=cat(-.92,3.238,-4,'socks','stand',0,.82,1.29)
 season.push(s=>{roaming.visible=s!==4&&s!==5})
 // Loose, tall bamboo at the west end of the stone court.
 for(let i=0;i<70;i++){
  const x=-12+r()*5,z=-23+r()*3,h=2+3*r(),y=ground(x,z)
  box(x,y+h*.48,z,.054,h,.054,0x687736)
  oval(x,y+h,z,.99,1.32,1.15,0x709544)
 }
}
