// Extra detail uses only the lot coordinates. Rebuilding one street must
// never move the next one, including any of the old camera landings.
const {sin,cos,PI}=Math
const timber=0x603b2d, oak=0x996042, teal=0x286361, warm=0xd39c57, pale=0xf3d7a7
const clay=0xac4f32, ink=0x412e30, tile=0x304959, ash=0x737b70
const seed=(x,y)=>{const f=sin(x*73.41+y*15.7)*8197.63;return f-Math.floor(f)}

export function quarters({put,box,post,ball,beam,ring,lamp,bough}){
 function planter(x,y,h,r=.18){
  post(x,y,h,r,.19,clay)
  ring(x,y,h+.184,r,warm)
  for(let k=0;k<8;k++){
   const t=k*2.4
   put('leaf',x+r*cos(t),y+r*sin(t),h+.25+k*.037,.073,.158,.07,k%2?0x718a3d:0x3c6b45,t,.84)
  }
 }
 function blind(x,y,h,w,shade){
  for(let k=-3;k<=3;k++){
   const u=x+w*k/7
   box(u,y,h,w*.14,.735,.057,shade)
   box(u,y-.006,h-.3,w*.14,.025,.063,pale)
  }
  box(x,y,h+.37,w+.19,.071,.093,timber)
 }
 function basket(x,y,h,r){
  post(x,y,h,r*.88,.026,0x785334)
  for(let i=0;i<6;i++)ring(x,y,h+.032+i*r*.115,r*(.88+i*.028),i%2?0xab763b:0xdbab64)
  for(let i=0;i<12;i++){
   const a=i*PI/6
   beam([x+.87*r*cos(a),y+.87*r*sin(a),h],[x+r*cos(a),y+r*sin(a),h+r*.64],.019,0x896038)
  }
 }
 function rope(a,b,sag,r=.022){
  const p=t=>a.map((v,j)=>v+(b[j]-v)*t-(j===2?sag*4*t*(1-t):0))
  for(let i=0;i<12;i++)beam(p(i/12),p((i+1)/12),r,0xc29760)
 }
 function mottled(x,y,h,r){
  const bark=0x503b2b
  // A westward lean and an open fork, visible from below.
  const fork=[x-.23*r,y+.1*r,h+.96*r]
  beam([x,y,h-.22],fork,.29*r,bark)
  for(let i=0;i<7;i++){
   const a=i*2.4,p=[x+.48*r*cos(a),y+.45*r*sin(a),h+r*(1.21+i*.126)]
   beam(fork,p,.126*r,bark)
   beam([x+.52*r*cos(a),y+.52*r*sin(a),h+.01],[x,y,h+.25*r],.089*r,bark)
   for(let j=-1;j<=1;j++){
    const t=a+j*.7,q=[p[0]+r*.39*cos(t),p[1]+r*.39*sin(t),p[2]+r*.29]
    beam(p,q,.039*r,bark)
    put('leaf',...q,r*.52,r*(.28+.09*sin(i)),r*.5,[0x244c40,0x456934,0x66924d,0xa2ab46][i>>1],t)
   }
  }
 }
 // Close street fronts, staggered lintels, doors, shutters and drying rails.
 function front(x,y,z,w,d,n){
  const f=y-d*.5, s=seed(x,y), side=s<.5?-1:1
  const u=x+side*w*.226
  box(u,f-.173,z+.63,1.1,1.26,.054,ink)
  for(const k of [-1,1]){
   box(u+.293*k,f-.216,z+.6,.5,1.18,.057,k>0?timber:oak)
   box(u+.56*k,f-.228,z+.65,.065,1.3,.082,timber)
  }
  box(u,f-.3,z+.07,1.38,.13,.52,ash)
  box(u,f-.42,z+1.42,1.61,.102,.77,tile,0,.145)
  if(s>.6)blind(u,f-.49,z+.97,1.21,s>.83?teal:clay)
  const sill=x-side*w*.219
  box(sill,f-.32,z+.51,w*.39,.121,.57,oak)
  for(let k=-3;k<=3;k++)box(sill+k*w*.049,f-.21,z+1.15,.036,1.16,.065,timber)
  if(s>.29)planter(sill+.38,f-.42,z+.571)
  if(n>1&&s>.33){
   box(x,f-.36,z+2.5,w*.91,.15,.91,timber)
   for(let i=-4;i<=4;i++)post(x+i*w*.108,f-.78,z+2.5,.035,.49,oak)
   box(x,f-.78,z+2.98,w*.92,.079,.087,oak)
   for(let k=0;k<3;k++)box(sill+.39*(k-1),f-.842,z+2.77,.37,.36+.1*k,.047,[teal,warm,pale][k])
  }
  if(s<.34)lamp(u+.81,f-.37,z+1.15,.14)
 }
 // Low-rise adjoining wings, raised attic rooms, double roofs and
 // different eave lines break up the long rows in plan and silhouette.
 function outbuildings(x,y,z,w,d,h,a,style){
  const s=seed(x,y), t=seed(y,x), sign=t>.5?1:-1
  const at=(u,v,q)=>[x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a),z+q]
  const old=y>350||x< -180
  const wall=old?[0xc5966e,0xa76b50,0xe2cca3]:[0xf1d8a0,0xd5a37e,0xc36e4c]
  const roof=old?0x43565a:0x293e50
  if(style==='outer'&&s<.56){
   const u=w*sign*.252,v=-d*.41,b=h*(.56+t*.31)
   put('home',...at(u,v,b/2-.59),w*.47,b+1.2,d*.68,wall[Math.floor(t*3)],a)
   put('hip',...at(u,v,b),d*.47,1.1+s,d*.02+w*.305,roof,a+PI/2)
  }else if(style==='outer'&&s<.8){
   const height=1.9+t*1.1
   put('home',...at(w*.15*sign,0,h+height/2-.45),w*.62,height+.95,d*.79,wall[0],a)
   put('hip',...at(w*.15*sign,0,h+height),w*.425,height*.67,d*.55,tile,a)
  }else if(s>.86){
   const u=w*sign*.39
   box(...at(u,0,h+.33),.61,2.48,.74,0x82664e,a)
   box(...at(u,0,h+1.63),.85,.16,.93,ash,a)
  }
  if(style==='outer'&&t<.26){
   // Small walled yard, left open towards the lane.
   box(...at(-w*.47,-d*.62,.26),.22,1.84,d*.45,0xc0a789,a)
   box(...at(-w*.47,-d*.62,1.23),.43,.18,d*.5,tile,a)
  }
  const landing=style==='row'?.18:0
  if(style==='outer'||style==='row'){
   const u=.23*w*sign, v=-.5*d
   box(...at(u,v-.046,landing+.7),1.49,1.56,.12,ink,a)
   box(...at(u,v-.27,landing+1.52),2.04,.14,.93,t<.3?teal:roof,a,.16)
   if(s>.49){
    box(...at(-u,v-.23,landing+.55),w*.33,.12,.71,oak,a)
    box(...at(-u,v-.21,landing+1.91),w*.36,.34,.62,t>.7?0x965638:0x46595b,a)
   }
   if(h>4&&s>.36){
    box(...at(0,v-.36,2.61),w*.94,.17,.98,oak,a)
    box(...at(0,v-.79,3.16),w*.96,.08,.09,timber,a)
    for(const side of [-1,1])post(...at(side*w*.44,v-.79,2.61),.064,.55)
   }
  }
 }
 function marketStall(j,x,y,h){
  const tint=[0xad573c,0x235d58,0xc79443,0x325562][j%4]
  box(x,y-.79,h+2.04,2.92,.083,.19,timber)
  for(let k=0;k<10;k++){
   const u=x+(k-4.5)*.291
   box(u,y-.927,h+1.922+.033*cos(k),.284,.321,.033,k%5===0?0xebc690:tint)
   if(k%5)box(u,y-.949,h+1.818+.033*cos(k),.274,.021,.014,pale)
  }
  if(j%3===2||j===0){
   // Painted fish over the short curtain.
   ball(x,y-.96,h+1.937,.213,.077,.011,pale)
   ball(x+.116,y-.973,h+1.958,.014,.013,.008,ink)
   for(const side of [-1,1])ball(x-.201,y-.966,h+1.94+side*.044,.099,.026,.011,pale,0,0,-side*.624)
  }
  if(j===8){
   basket(x+1.114,y-.066,h+.412,.231)
   for(let k=0;k<6;k++)ball(x+1.09+.134*sin(k*2.4),y-.067+.114*cos(k*2.4),h+.551,.054,.067,.057,k%2?0xb9672d:warm)
  }
  if(j%3!==2){
   const t=j%2?1:-1
   basket(x+t*1.03,y-.8,h,.236)
   if(j%2)basket(x-t*.74,y+.05,h+.412,.251)
   else for(let k=0;k<5;k++)ring(x-.58,y-.72,h+.016+.021*k,.17-.013*k,0xbb915e)
  }
  // Water carried off the quay catches a narrow reflection of the sky.
  for(let k=0;k<9;k++){
   const u=x+1.03*sin(k*5.3+j),v=y-.57-.131*k
   put('leaf',u,v,h+.006,.171*(1+.56*cos(k)),.005,.033+.104*seed(j,k),k%2?0x8a9692:0x87867a,j+k)
  }
  if(j===3||j===6){
   for(let i=0;i<4;i++)box(x+.935+.07*i,y-.319,h+.429,.071,.031,.478,teal)
   box(x+1.04,y-.539,h+.29,.281,.286,.032,teal)
   box(x+1.04,y-.56,h+.193,.281,.022,.013,pale)
  }
 }
 function lanes(){
  // A house reached from two street levels. The far end sits on the
  // retaining wall. A low covered passage leads from market to courtyard.
  for(const [x,y,w,d,n] of [[-9.43,27.8,5.01,4.2,2],[-13.89,27.5,3.81,3.82,1],[-18.99,27.74,3.53,4.26,3],[-23.35,27.45,5.03,3.68,2],[-28.97,27.66,5.58,4.22,1]]){
   const h=n*2.58, f=y-d/2
   put('home',x,y,4+h/2,w,h,d,n===1?0xa8653e:n===2?0xf3d4a5:0xc0936b)
   put('roof',x,y,4+h,w*.619,1.55,d*.687,n===2?tile:0x526360)
   box(x,y,4+h+1.33,w*.78,.11,.15,ash)
   for(let i=-2;i<=2;i++)post(x+w*.233*i,f-.064,4,.086,h,timber)
   for(let i=1;i<=n;i++)box(x,f-.049,4+2.58*i-.07,w+.19,.19,.33,timber)
   front(x,y,4,w,d,n)
  }
  post(-15.42,25.23,4,.212,4.55,0x493323)
  for(let i=0;i<14;i++){
   const a=i*2.4
   const p=[-14.98+.88*cos(a),25.89+.43*sin(a),10.32+.211*i]
   beam([-15.42,25.23,7.2+i*.12],p,.1,timber)
   if(i>5&&p[0]>-15.32)put('leaf',...p,1.35,.69,1.09,i%2?0x55714b:0x809140,a)
  }
  // Upper and lower door share a lintel line with the neighbouring windows.
  box(-18.96,30.41,11.12,4.03,2.24,1.04,0xe0bd86)
  box(-18.85,30.97,10.73,1.26,1.46,.12,timber)
  box(-18.85,31.01,11.31,1.12,.92,.08,0xe2ab61)
  for(let k=-4;k<=4;k++)box(-18.85+k*.139,31.06,11.27,.028,.98,.034,oak)
  for(let k=0;k<4;k++)box(-18.85,31.06,10.84+k*.28,1.24,.045,.039,timber)
  box(-18.85,31.06,10.82,.046,1.64,.051,timber)
  for(const side of [-1,1]){
   ball(-18.85+.117*side,31.106,10.62,.042,.042,.03,warm)
   ring(-18.85+.117*side,31.13,10.56,.058,warm,0)
  }
  box(-18.85,31.13,11.93,1.71,.09,.72,tile,0,-.17)
  put('roof',-18.97,29.33,12.18,2.63,1.26,2.44,0x45555a)
  for(let i=0;i<6;i++)box(-16.46,27.91+i*.29,4.046,1.47,.09,.26,ash)
  for(const s of [-1,1])post(-16.44+s*.66,27.29,4,.086,5.73,timber)
  box(-16.44,29.76,5.12,1.58,2.26,.17,timber)
  blind(-16.44,29.45,5.36,1.49,teal)
  for(let i=0;i<4;i++)planter(-17.68-i*.43,31.31,10)
  // Morning tea above the busy stall. A few strands hang out to dry.
  for(let j=0;j<24;j++)box(-20.3+j*.062,32,10.024,.059,.048,.89,j%4?0xc79d63:0x936539)
  for(let k=0;k<2;k++){
   const x=-20.06+k*.69
   for(let j=0;j<6;j++)ring(x,31.98,10.086+j*.016,.116+.012*j,teal)
   post(x,31.98,10.092,.143,.074,0xa36a24)
  }
  for(const x of [-21.35,-17.38])post(x,31.23,10,.055,2.33,timber)
  rope([-21.35,31.23,12.22],[-17.38,31.23,12.22],.19)
  for(let i=0;i<11;i++){
   const x=-20.99+.161*i,h=11.76+.072*cos(i)
   post(x,31.23,h,.011,.39,warm)
   ball(x,31.23,h,.057,.18,.041,i%3?0xd09258:0xa5683a)
   for(const side of [-1,1])ball(x+side*.024,31.23,h+.172,.029,.07,.017,warm,0,0,-side*.52)
  }
  lamp(-17.38,31.23,11.84,.19)
  for(let k=0;k<18;k++){
   const x=-20.82+1.11*cos(k*2.4),y=33.84+.54*sin(k*2.4)
   ball(x,y,10.006,.088,.006,.059,k%3?0xb39267:0xe3b65a,k)
  }
  for(const x of [-24,-29]){
   rope([x-1.9,25.48,6.15],[x+1.9,25.48,6.06],.23)
   for(let j=-2;j<=2;j++)box(x+j*.46,25.48,5.66+.038*j*j,.42,.465,.043,[clay,teal,pale][(j+2)%3],.12*j)
  }
  // The drying yard is occupied even while the shop is closed.
  for(let k=0;k<7;k++){
   const x=-30.14+k*.18
   post(x,89.26,27,.077,.66+.07*k,0xdaa050)
   for(let j=0;j<3;j++)ring(x,89.26,27.18+j*.197,.079,timber)
  }
  blind(-26,89.04,28.69,2.24,0x995331)
  // Slender service stairs carry the cats, not the carts.
  for(const side of [-1,1]){
   for(const h of [10,18,27,37,43]){
    const v=[10,18,27,37,43].indexOf(h)*22+44
    box(side*3.66,v-2,h+.137,1.19,.274,2.36,ash)
    if(side>0)planter(3.77,v-1.39,h+.274,.256)
    else basket(-3.76,v-1.39,h+.274,.26)
   }
  }
 }
 function banks(){
  // Nine wet risers, a mooring rope, tide stains and the pale edge of
  // a plank worn by years of rope sliding over the end of the pier.
  for(let i=0;i<9;i++){
   const y=-140.53-.413*i,h=-4.005-.18*(i+1)
   box(6.99,y-.155,h+.003,1.316,.009,.059,i<6?0xd3ae85:0x658788)
   for(let j=0;j<4;j++)ball(6.48+.94*seed(i,j),y+.097*cos(i+j),h+.009,.094,.006,.049,0xb7b8a1)
  }
  for(let i=-10;i<=10;i++){
   const x=i*20+10
   for(const side of [-1,1]){
    const u=x+side*2.27
    for(let j=0;j<3;j++)post(u,-146.2,-6+j*.112,.191,.113,[0x334e4d,0x566c54,0x7b684a][j])
    rope([u,-135,-3.61],[u,-140.6,-3.61],.55)
    if(i!==0&&i!==-1||side>0)rope([u,-140.6,-3.61],[u,-146.2,-3.61],.61)
    for(let k=0;k<4;k++)ring(u,-146.2,-3.79+k*.053,.188,0xc8a163)
   }
  }
  basket(11.67,-140,-4.005,.3)
  // Low, unoccupied platform west of the bustle. Wet side faces the river.
  for(let j=0;j<23;j++){
   const x=-16.47+.311*j
   box(x,-144.73,-4.086,.303,.16,2.06,j%3?timber:oak)
   if(j%6===0)post(x,-145.41,-6.4,.094,2.59)
  }
  for(let k=0;k<8;k++)box(-16.39,-143.63+k*.36,-4.01-k*.18,1.06,.155,.35,ash)
  box(-16.38,-139.78,-5.372,2.32,.12,2.41,0x767f70)
  for(let i=0;i<3;i++)ring(-16.97,-139.3,-5.29+i*.037,.26,0xcfa869)
 }
 function ramp(x0,x1,y0,y1,h0,h1,hillside){
  const dx=x1-x0,dy=y1-y0,d=Math.hypot(dx,dy),rise=h1-h0
  const a=Math.atan2(dy,dx),tilt=Math.atan2(rise,d)
  const at=(f,u,h)=>[x0+f*dx-u*dy/d,y0+f*dy+u*dx/d,h0+rise*f+h]
  box(...at(.5,0,-.195),Math.hypot(d,rise),.39,7.96,0x957757,a,0,tilt)
  for(const side of [-1,1]){
   const y=side*3.78
   for(let i=0;i<=12;i++){
    const [x,v,z]=at(i/12,y,0)
    post(x,v,z-.12,.096,.91,timber)
    if(!(i%3)){
     const bed=Math.min(z-.42,hillside(x,v)-.25)
     post(x,v,bed,.27,z-bed-.12,0x6c5140)
     post(x,v,bed,.42,.41,ash)
     if(i===3||i===9){
      post(x,v,z+.76,.075,1.35,oak)
      lamp(x,v,z+2.18,.244)
     }
    }
   }
   for(const h of [.74,.33,-.24])beam(at(0,y,h),at(1,y,h),h<0?.31:.13,h<0?timber:clay)
  }
 }
 function roots(x,y,h){
  for(let k=0;k<43;k++){
   const t=k*2.4,d=3+4*seed(k,x)
   const u=x+d*cos(t),v=y+d*sin(t)
   put('leaf',u,v,h+.02,.12,.018,.05,k%4?0xc7a359:0xb0632d,t)
   if(k%4)continue
   const end=[u,v,h+.012]
   bough([x+.81*cos(t),y+.81*sin(t),h+1.19],end,.34,0x594332)
   for(const side of [-1,1])bough(end,[u+.81*cos(t+side),v+.81*sin(t+side),h],.125,0x624734)
  }
  for(let i=0;i<27;i++){
   const a=i*2.4,r=1.23+seed(i,y)
   const q=[x+r*cos(a),y+r*sin(a),h+1+.54*seed(i,x)]
   bough([x+1.44*cos(a+.23),y+1.44*sin(a+.23),h+3+3*seed(i,x)],q,.26,i%3?0x583f2d:0x64492c)
   for(let j=0;j<6;j++){
    const t=j*2.4
    put('leaf',q[0]+.7*cos(a)+cos(t)*.22,q[1]+.7*sin(a)+sin(t)*.22,h+.11+.024*j,.11,.193,.086,j%2?0x889943:0x4b773e,t,.57)
   }
  }
  for(let j=0;j<24;j++){
   const a=j*2.4
   const p=[x+6.4*cos(a),y+6.4*sin(a),h+5.92+j%4]
   const a1=[x+3.45*cos(a+.24),y+2.86*sin(a+.24),h+4.57+(j%5)*.51]
   bough([x,y,h+3.47+(j%5)*.68],a1,.41,0x58432d)
   bough(a1,p,.21,0x65432c)
   // Sun catches the loose ends of the boughs below the dense crown.
   for(let m=0;m<4;m++){
    const q=[p[0]+.61*cos(a+m),p[1]+.69*sin(a+m),p[2]-.75+.24*m]
    bough(p,q,.077,0x664c35)
    for(let k=0;k<11;k++){
     const t=k*2.4+m
     put('leaf',q[0]+.45*cos(t),q[1]+.46*sin(t),q[2]-.33+.093*k,.319,.113,.199,[0x96a74d,0x657f36,0x37613f][k%3],t,.67)
    }
   }
   for(let k=0;k<5;k++)put('leaf',p[0]+1.3*sin(k*2.4),p[1]+cos(k*2.4),p[2]+k*.39,1.43,.63,1.18,[0x234433,0x487644,0x80a349][k%3],k)
  }
 }
 return {front,outbuildings,marketStall,lanes,banks,ramp,roots,mottled,planter,blind,basket,rope}
}
