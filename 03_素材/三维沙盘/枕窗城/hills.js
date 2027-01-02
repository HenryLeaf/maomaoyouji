import {ground,raw,bank,creek,delta,ridge,snow,south} from './land.js'
import {T,box,oval,field,tree,mesh,abs,r,cos,sin,PI,min,max,pick,plate,block,homes} from './craft.js'
export function hills(){
 const color=(x,y,z)=>y<.2?0xa69774:y<.68||delta(x,z)>0?0xd6bb82:y<1.22&&z<10?0x9d956e:y>27?0x516848:0x506545
 // Fine near the houses, coarse in the hills beyond. Identical boundary samples.
 const xs=[-650,-206,-32,32,206,650],zs=[-588,-158,-54,8,148,588],nx=[89,175,160,175,89],nz=[80,105,155,120,70]
 for(let a=0;a<nx.length;a++)for(let b=0;b<nz.length;b++)
  field(xs[a],xs[a+1],zs[b],zs[b+1],nx[a],nz[b],ground,color)
 // Broken layers of ridges, most of the old mountain outside the picture.
 for(let j=0;j<4;j++)for(let i=0;i<39;i++){
  const x=-620+32*i,z=-350-75*j+r()*22,h=(44+45*r()+j*31)*(1+.44*cos(x*.032+j))
  oval(x,h*.17,z,94+r()*90,h*1.64,94, [0x376953,0x35605a,0x355574,0x44628a][j],r(),.16)
 }
 for(let i=0;i<3100;i++){
  const x=r()*640-320,z=r()*375-222,y=ground(x,z)
  if(y<1||abs(x)<11&&z<0||abs(x-creek(-z))<3||z>0&&z<85||abs(x)<16&&z>88&&z<122)continue
  if(x>-199&&x<110&&z>-223&&z<15){
   if(abs(x)<19||z< -145&&abs(x+65+12*sin((bank(x)-z)*.05))<2||abs(x+40)<3||abs(x-65)<3||homes.some(h=>abs(h.x-x)<h.w/2+1.3&&abs(h.z-z)<h.depth/2+1.4))continue
  }
  if(i%3===0)tree(x,y-.15,z,2+r()*5,i%41===0)
  else oval(x,y+.9,z,3+r()*3,3+r()*5,3+r()*3,pick([0x33674c,0x426c49,0x73924b,0x245950]))
 }
 // The stream runs down to the quay. A short stone span carries the path.
 const p=[],c=[],ix=[]
 for(let i=0;i<=204;i++){
  const d=i*.4,x=creek(d),y=max(.02,min(raw(x,-d),.91*(bank(x)+d)+.04)-.25)
  for(const s of [-1,1]){p.push(x+s*.95,y,-d);c.push(.09,.41,.39)}
  if(i){const a=2*i;ix.push(a-2,a-1,a,a,a-1,a+1)}
  if(i%2===0)for(const s of [-1,1])oval(x+s*1.15,y-.06,-d,.74,.48,1.07,0x8a9181)
 }
 mesh(p,c,ix)
 const d=26,x=creek(d),y=ground(x-3,-d)+.45
 for(let i=-8;i<=8;i++)plate(x+.41*i,y-.014*i*i,-d,.415,1.24,0xa9a192,.33)
 for(let i=0;i<50;i++){
  const x=130+r()*46,z=31+r()*6-.2*(x-153)
  if(delta(x,z)>.24)oval(x,delta(x,z),z,2,.4,1.5,0x94a646)
 }
 for(let i=0;i<14;i++){
  const x=6+r()*8,z=-44+r()*3
  box(x,ground(x,z)+.035,z,.34,.07,.45,0x537943)
  oval(x,ground(x,z)+.125,z,.22,.19,.2,0xd78b26)
 }
 for(let i=0;i<85;i++){
  const x=-7-r()*6,z=-92+r()*17,h=3+r()*4,y=ground(x,z)
  box(x,y+h*.48,z,.047,h,.047,0x557444)
  oval(x,y+h,z,1,1.58,1.16,0x5b934e,r())
 }
 for(let i=0;i<25;i++){
  const x=r()*23-12,z=south(x)+r()*2
  oval(x,ground(x,z)-.04,z,1+r(),.77,1,0x8d9186)
 }
 tree(-3,ground(-3,115)-.12,115,6)
}
