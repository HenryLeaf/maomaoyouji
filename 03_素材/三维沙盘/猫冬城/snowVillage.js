import {X,Y,Z,cabins} from './snowline.js'
import {pad} from './hillside.js'
const {sin,cos,PI}=Math
const pale=0xe8f1ff,oak=0x975531,beamBrown=0x48271d,ash=0x5b4a45
export function village(kit){
 const {box,put,local,post,beam,ball,roof,cat,only,pine,chimneys,ground,foundation}=kit
 const drift=(x,y,z,a,b,c)=>put('bank',x,y,z,a,b,c,pale)
 // The approach, the main street and the window share the same terrain.
 for(let j=0;j<230;j++){
  const u=-124+(j*137%193),v=sin(j*123)*37
  if(Math.abs(v)<(u< -26?9:24)||u>28&&v<0)continue
  const x=X+u,z=Z+v
  if(ground(x,z)>28)continue
  pine(x,z,6+5*(1+sin(j*4)),false,foundation)
 }
 only('snow',()=>{
  drift(X-21,Y-.24,Z+5.4,6.5,3.26,4.1)
  drift(X-23,Y-.28,Z+7.4,7,2.46,4.8)
  drift(X-18,Y-.25,Z+4.8,4.2,2.3,3.3)
 })
 for(let i=0;i<22;i++){
  const x=X-110+2*i,z=Z-8+1.7*cos(i)
  const y=foundation(x,z)
  put('lump',x,y,z,2.1,1.7+sin(i)*.6,1.6,0x62594f,i)
  for(let j=0;j<9;j++){
   const a=x+cos(j),b=z+2+sin(j),h=foundation(a,b)
   beam([a,h,b],[a+.16,h+.42+.18*sin(j*11),b],.032,0xa7884f)
  }
 }
 cabins.forEach(([u,v],i)=>{
  const x=X+u,z=Z+v,y=ground(x,z)+.24,a=v>0?PI:0
  const wood=[0x86452b,0x754636,0x935136,0x684031][i%4]
  local(x,y,z,a,()=>{
   pad(kit,x,z,a,y,7.4,5,0x675852)
   box(0,-.08,0,7.48,.16,5.1,oak)
   box(0,1.22,-2.42,7.4,2.44,.16,wood)
   for(const s of [-1,1]){
    box(s*3.62,1.22,0,.16,2.44,5,wood)
    for(let k=0;k<3;k++)box(s*3.37,k*.12-.33,2.91,.18,.58,.17,ash)
    post(s*3.37,0,2.91,.093,2.3,beamBrown)
   }
   // Continuous lintel. The middle bay looks out over the dry porch.
   box(-2.61,1.21,2.42,2.18,2.42,.16,wood)
   box(3.33,1.21,2.42,.74,2.42,.16,wood)
   box(.81,2.11,2.42,4.49,.62,.16,wood)
   box(0,.22,2.42,3.1,.44,.16,wood)
   box(2.26,.92,2.44,1.45,1.84,.16,beamBrown)
   for(let k=0;k<6;k++)box(1.7+k*.226,.9,2.54,.217,1.74,.06,oak)
   if(i)put('paper',0,1.12,2.46,3.06,1.37,.06,0xffcc81)
   for(const p of [-1.55,-.49,1.56])box(p,1.12,2.42,.088,1.53,.34,beamBrown)
   for(const h of [.44,1.8])box(0,h,2.38,3.3,.09,.54,oak)
   for(let j=0;j<5;j++)box(0,-.07,2.61+j*.21,7.42,.14,.202,oak)
   for(let j=0;j<2;j++)box(2.24,-.145-j*.09,3.67+.25*j,1.65,.24,.26,wood)
   for(let j=0;j<12;j++)box(-2.62,.12+j*.2,2.51,2.13,.034,.035,beamBrown)
   put('gable',0,2.38,0,7.36,1.65,5,wood)
   roof(8.58,7.42,2.02,2.18,.46)
   post(-2.4,.62,.42,.3,4.53,ash)
   post(-2.4,5.06,.42,.38,.18,beamBrown)
   chimneys.push(kit.world(-2.4,5.23,.42))
   only('snow',()=>{
    // Dark wet shingles show through where heat escapes around the flue.
    ball(-2.4,4.5,.46,.61,.065,.53,0x514448,0,.532)
    for(let j=0;j<10;j++)drift(-3.2+j*.38,-.27,3.78+.08*sin(j),.93,.54+.12*cos(j),.51)
    drift(-4.47,-.26,.51,.91,1.33,3.6)
   })
   for(let j=0;j<4;j++)for(let k=0;k<6-j;k++){
    const p=-3.22+k*.21+j*.106,b=.1+.18*j
    put('post',p,b,2.97,.107,.73,.107,beamBrown,0,PI/2)
    put('post',p,b,3.34,.088,.016,.088,k%2?0xe6ad72:0xc38654,0,PI/2)
   }
   for(const p of [-3.03,-2.47])beam([p,.02,3.38],[p,.8,3.32],.038,0xe1b579)
   if(i)return
   // Wood stove, stove pipe, woven mat, and a low sleeping place.
   box(-2.4,.42,.42,1.02,.84,1.06,ash)
   box(-2.4,.88,.42,1.17,.12,1.19,beamBrown)
   box(-1.88,.44,.42,.06,.53,.8,beamBrown)
   for(let j=0;j<13;j++){
    const z=.105+j*.052,h=.08+.11*sin(j*3.86)**2
    put('glow',-1.84,.22+h,z,.043,h,.062,j%2?0xff953d:0xff6025)
    if(j%3===0)box(-1.79,.44,z,.036,.56,.027,beamBrown)
   }
   for(const h of [.183,.706])box(-1.81,h,.42,.12,.05,.86,ash)
   beam([-1.78,.28,.12],[-1.78,.33,.6],.074,0x592f21)
   for(let j=0;j<13;j++)box(-.57,.047,.8+j*.098,1.93,.094,.1,j%2?0x9c6145:0xb27851)
   ball(-.59,.139,1.37,.8,.097,.53,0xb45a38)
   kit.bowl(.48,.01,1.22,.183,0x486959)
   // A cold rim leaves the centre of the window open to the view.
   only('longWinter',()=>{
    for(let j=0;j<45;j++){
     const p=-1.48+j*.067,r=.035+.075*sin(j*3.6)**4
     put('lump',p,.477,2.4,.061,r,.048,0xd3e4f5)
    }
   })
   cat(-.55,.219,1.26,2.03,0xe9a25c,'hearth')
  })
 })
 local(X,Y,Z,0,()=>{
  for(const p of [-3.9,-2.48])post(p,-.25,-1.03,.101,1.75,beamBrown)
  for(let j=0;j<8;j++)box(-3.76+.168*j,.59,-1.03,.152,1.2,.095,oak)
  for(const h of [.29,1])box(-3.17,h,-.97,1.44,.09,.083,beamBrown)
  only('snow',()=>{
   drift(-3.29,-.16,-.97,1.91,.9,.82)
   drift(-3.17,1.2,-1.03,.7,.12,.16)
   for(let j=0;j<32;j++){
    const u=-19+1.46*j
    for(const s of [-1,1]){
     if(s<0&&cabins.some(([x,z])=>z<0&&Math.abs(u-x-2.3)<1.6))continue
     if(s>0&&cabins.some(([x,z])=>z>0&&Math.abs(u-x+2.3)<1.6))continue
     if(s<0&&Math.abs(u)<1.8)continue
     drift(u,-.28,s*(2.02+.16*cos(j)),1.7,.77+.39*cos(j*4+s),.93)
    }
   }
   for(let j=0;j<74;j++){
    const a=j*.58-18,b=.2*sin(a*.6)+(j%2?.1:-.1)
    ball(a,.007,b,.123,.012,.09,0x9baec4)
    for(let k=-1;k<=1;k++)ball(a+.12,.007,b+.065*k,.042,.012,.034,0x9baec4)
   }
  })
  cat(.43,.24,-2.77,-.81,0xbc6739,'sit')
 })
 // Thin branches retain a windward mantle of rime only during a cold fog.
 for(let i=0;i<16;i++){
  const x=X+32+i*1.31,z=Z-2-4*sin(i*4),y=foundation(x,z)
  local(x,y,z,0,()=>{
   function limb(a,angle,h,n,j){
    const b=[a[0]+sin(angle)*h,a[1]+cos(angle)*h,a[2]+.36*sin(j)*h]
    beam(a,b,.012*n*n,0x63524e)
    only('rime',()=>beam(a.map((v,k)=>v+(k===0?.03:.012)),b.map((v,k)=>v+(k===0?.03:.012)),.012*n*n+.061,0xf8fdff))
    if(n>1)for(const s of [-1,1])limb(b,angle*.76+s*(.29+.28*sin(j+s)**2),h*.72,n-1,j*2+s)
    else{
     only('thaw',()=>put('lump',...b,.36,.4,.46,0x688749))
     only('rime',()=>{
      for(let k=-2;k<=2;k++){
       const d=angle+k*.42,l=.52+.17*cos(j*7+k*32)
       const tip=[b[0]+sin(d)*l,b[1]+cos(d)*l,b[2]+.34*sin(j+k)]
       beam(b,tip,.039,0xe5f6ff)
       beam(tip,[tip[0]+.18*sin(d+.6),tip[1]+.2,tip[2]-.12],.021,pale)
      }
     })
    }
   }
   limb([0,-.1,0],sin(i)*.15,1.95+.43*cos(i*7),5,i+3)
  })
 }
 for(let j=0;j<29;j++){
  const x=X+55+(j%2?-1:1)*(5.3+5*sin(j*1.76)**2),z=Z-37+1.73*j
  pine(x,z,10+5*sin(j*.43),j>=16,foundation)
 }
}

// Only the remote north bay is cut. The ice shader handles the buried leaf and bubbles.
export function quarry({only,box,put,beam,cat,pine,foundation}){
 for(let i=-3;i<=3;i++)pine(96+i*4,-853-i*1.43,13+4*cos(i*4),false,foundation)
 only('longWinter',()=>{
  for(const s of [-1,1]){
   box(157+s*.966,-.19,-945,.078,.38,1.9,0x749fb5)
   box(157,-.19,-945+s*.966,1.9,.38,.078,0x749fb5)
   for(let j=0;j<19;j++)put('lump',156.05+j*.105,.006,-945+s*.99,.101,.07+.04*cos(j),.085,0xcedfee)
  }
  box(157,-.36,-945,2,.04,2,0x155366)
  const x=155.02,z=-945.92
  for(const s of [-1,1]){
   box(x+s*.37,.065,z,.066,.124,1.64,oak)
   beam([x+s*.37,.065,z-.81],[x+s*.37,.29,z-1.04],.066,oak)
   for(let j=0;j<18;j++){
    const end=z-j*4
    if(foundation(x+s*.37,end-4)>-.05)break
    box(x+s*.37,.017,end-2,.078,.028,4,0x90acbf)
   }
  }
  for(let j=-4;j<=4;j++)box(x,.164,z+.172*j,1.01,.081,.152,oak)
  for(const j of [-1,1]){
   box(x,.41,z+j*.347,.68,.41,.661,0x85bfcf)
   box(x,.617,z+j*.347,.66,.012,.64,0xc8e7ec)
   box(x,.644,z+j*.347,.92,.035,.034,oak)
   for(const s of [-1,1])beam([x+s*.46,.64,z+j*.347],[x+s*.46,.19,z+j*.347],.036,oak)
  }
  for(let j=0;j<4;j++){
   const u=158.6+j*.63
   box(u,.223,-945.56,.59,.445,.62,0x749fbb)
   box(u,.447,-945.56,.57,.015,.61,0xc7e6f6)
  }
  cat(154.15,.01,-947.16,1.95,0x986c56,'sit')
 })
}
