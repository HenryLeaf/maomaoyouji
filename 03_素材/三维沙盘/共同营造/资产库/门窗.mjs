export function facade(put,{w,lit},H,f,door,wood,dark){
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
