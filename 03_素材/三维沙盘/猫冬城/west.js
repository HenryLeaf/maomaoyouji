// Upper room on the edge of the western pines. Its sill, shutters and the
// outside view use the same aperture. Local +Z faces west, +X faces south.
import {plinth} from './hillside.js'
import {metrics} from '../共同营造/世界.js'
export function westRoom(k){
 const {box,post,put,beam,local,only,roof,cat,bowl,lamp,sites3,ground,glints,world,stack}=k
 const [,x,,v]=sites3[1],z=v-13.34,y=ground(x,z)+.24
 const walnut=0x63382b,edge=0x3c2323,honey=0xb67a47,rose=0x995639,paper=0xf8c789
 local(x,y,z,-Math.PI/2,()=>{
  plinth(6.22,8.12,metrics.猫冬城,(u,w)=>k.foundation(x-w,z+u)-y,box,0x655D60)
  box(0,1.16,0,6,2.32,8,walnut)
  for(const side of [-1,1]){
   for(const a of [-2.91,0,2.91])box(a,1.17,side*4,.16,2.34,.18,edge)
   box(0,2.31,side*4,6.35,.28,.24,edge)
   box(side*3,2.31,0,.2,.28,8,edge)
   for(const a of [-1.44,1.44]){
    put('evening',a,1.1,side*4.05,1.65,.97,.07,paper)
    box(a,1.1,side*4.11,.06,.97,.07,walnut)
    box(a,1.25,side*4.11,1.68,.06,.07,walnut)
    box(a,.58,side*4.12,1.88,.13,.31,edge)
   }
  }
  box(3.04,.72,.71,.13,1.44,1.46,edge)
  box(3.12,.68,.71,.06,1.36,1.24,rose)
  box(3.16,.73,.35,.08,.07,.19,edge)
  box(3.34,1.56,.71,1.02,.12,1.88,edge,0,0,-.21)
  for(let i=0;i<3;i++)box(3.22+i*.31,-.68-i*.14,.71,.36,1.41,1.72,0x776b67)
  local(0,2.41,0,0,()=>{
   for(let j=-9;j<=9;j++)box(.311*j,-.046,0,.307,.092,8,j%3?0x855039:0x986041)
   box(0,1.36,-3.9,6,2.75,.22,walnut)
   put('lit',0,2.32,2.12,3.84,.76,.05,0xffe7ac)
   for(let j=-2;j<=2;j++)box(.74*j,2.32,2.16,.06,.77,.06,edge)
   for(const s of [-1,1]){
    box(s*2.898,1.36,0,.21,2.75,8,walnut)
    for(let j=-3;j<=3;j++)box(s*2.79,1.37,1.19*j,.15,2.8,.13,edge)
    box(s*2.61,1.36,3.93,.81,2.74,.19,walnut)
    box(s*2.14,1.37,3.94,.16,2.77,.24,edge)
    // The two folded leaves rest against the wall beside the opening.
    for(let i=0;i<3;i++)box(s*(2.27+i*.28),1.37,4.06,.253,1.57,.12,rose)
    for(const i of [-1,1])box(s*2.55,1.36+i*.5,4.13,.81,.075,.05,edge)
    for(let j=-4;j<=4;j++)box(s*2.54,2.56,j*.96,.94,.159,.115,walnut)
    put('gable',s*2.895,2.72,0,.21,2.86,8,rose)
   }
   box(0,2.48,3.95,4.22,.51,.23,walnut)
   box(0,.29,3.95,4.22,.58,.22,walnut)
   box(0,.202,3.31,4.42,.4,1.33,edge)
   // Two worn steps up onto a very deep sill.
   box(.12,.113,2.31,1.41,.22,.61,rose)
   for(let i=0;i<8;i++)box(0,.476,2.637+.218*i,4.42,.163,.214,i%3?0x995d3c:0xa26a42)
   box(0,.582,4.34,4.57,.09,.11,edge)
   for(const s of [-1,1]){
    box(s*1.93,1.405,3.966,.17,1.69,.18,walnut)
    beam([s*2.01,1.57,4.1],[s*1.54,2.226,4.1],.135,walnut)
   }
   // A cross-piece projects just far enough to prop the paper lattice.
   for(let j=-7;j<=7;j++){
    box(j*.254,2.131,4.56,.248,.05,1.28,paper,0,.156)
    box(j*.254+.122,2.09,4.56,.024,.049,1.29,edge,0,.156)
   }
   for(const i of [-1,1])beam([1.855*i,1.04,4.038],[1.65*i,2.026,5.138],.059,walnut)
   box(0,2.016,5.188,3.88,.096,.072,edge)
   box(-.89,.581,3.382,1.7,.038,1.15,0x94693b)
   for(let j=-20;j<=20;j++)box(-.89+.041*j,.602,3.382,.023,.011,1.13,j%3?0xd4a865:honey)
   for(const i of [-1,1])box(-.89,.605,3.38+.51*i,1.69,.015,.035,0x62402b)
   cat(-.73,.612,3.46,2.557,0xbd7641,'sleep')
   box(.94,.569,3.09,.9,.022,.72,0x3b5662, .13)
   bowl(.96,.581,3.08,.237,0x478a96)
   // Light on the inside of the room comes from the open window.
   for(let i=-2;i<=2;i++)box(0,2.62,1.62*i,6.1,.2,.19,edge)
   box(0,2.803,0,6,.16,8,walnut)
   lamp(-1.96,1.98,1.62,.16)
   for(let i=-1;i<=1;i++)box(.36+i*1.59,.43,-3.32,1.54,.86,.81,walnut)
   box(.36,.89,-3.31,4.87,.09,.92,honey)
   for(let i=-3;i<1;i++)bowl(i*.46,.94,-3.32,.176,i%2?0xf3e4cf:0x578788)
   roof(7.25,9.84,2.19,3.4,.315)
   stack(-1.94,3.4,-2.02,2.68)
   glints.push([world(0,1.2,4.14),-Math.PI/2,2.46,1])
  })
 })
 return {x,y:y+2.41,z}
}
