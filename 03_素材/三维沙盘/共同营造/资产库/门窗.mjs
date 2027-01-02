export function facade(put,{w,lit,use,side},H,f,door,wood,dark){
  if(use){
   // 山墙的高窗、晒席通风口或舟户的长窗。底框与窗楣沿同一墙面。
   for(const a of [-1,1]){
    const x=a*(w/2+.012),center=side*a*f*.21
    const dry=use==='晒席',boat=use==='舟户'
    const width=dry?1.16:boat?.88:.55,y=dry?H*.74:.68
    put(x,y,center,.05,.42,width+.1,dark)
    put(x+a*.026,y,center,.024,.34,width,lit?0xffdd9c:0x85908e,0,lit?'glass':'box')
    put(x+a*.043,y-.229,center,.18,.055,width+.21,wood)
    put(x+a*.042,y+.238,center,.15,.065,width+.24,wood)
    const count=dry?9:boat?4:2
    for(let j=1;j<count;j++)put(x+a*.05,y,center+width*(j/count-.5),.03,.37,.026,wood)
    if(boat)put(x+a*.079,y+.292,center,.29,.055,width+.37,0x4a4035)
    for(const edge of [-1,1])put(x,H/2,edge*(f-.065),.07,H,.096,wood)
    put(x,H-.055,0,.08,.115,f*2,wood)
   }
  }
  put(0,door.h2/2,f+.01,door.w2,door.h2,.044,dark)
  for(const sign of [-1,1]){
   put(sign*(w/2-.045),H/2,f,.1,H,.11,wood)
   put(sign*(door.w2+.044)/2,door.h2/2,f+.024,.044,door.h2,.065,wood)
   const u=sign*w*.307
   put(u,.71,f+.026,.67,.49,.06,dark)
   put(u,.71,f+.059,.57,.4,.02,lit?0xf8dc9c:0x96a09a,0,lit?'glass':'box')
   put(u,.71,f+.08,.032,.43,.04,wood)
   put(u,.415,f+.12,.77,.085,.32,wood)
   put(u,.72,-f-.015,.58,.4,.04,wood)
   put(0,H*.86,sign*f,w+.1,.083,.095,wood)
  }
}
