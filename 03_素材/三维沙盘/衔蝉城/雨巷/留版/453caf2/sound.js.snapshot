// Local synthesis only. The source buffers cycle independently on each side.
export function soundscape(){
 let ctx,master,rain,steps,noise,timeout,playing=false,under=false,wet=1,walking=0
 function bus(parent,gain){
  const g=ctx.createGain();g.gain.value=gain;g.connect(parent);return g
 }
 function source(buffer,parent){
  const s=ctx.createBufferSource();s.buffer=buffer;s.connect(parent);return s
 }
 function hiss(seconds){
  const buf=ctx.createBuffer(2,Math.round(ctx.sampleRate*seconds),ctx.sampleRate)
  for(let j=0;j<2;j++){
   const a=buf.getChannelData(j)
   for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  }
  return buf
 }
 function filter(parent,type,freq,q){
  const f=ctx.createBiquadFilter()
  f.type=type;f.frequency.value=freq;f.Q.value=q;f.connect(parent)
  return f
 }
 function init(){
  ctx=new AudioContext()
  master=bus(ctx.destination,0);rain=bus(master,.7);steps=bus(master,.15)
  noise=hiss(4.26)
  for(const [p,type,hz,q,gain,speed] of [
   [rain,'lowpass',1360,.37,.41,1],[rain,'bandpass',4900,.71,.086,1.126],
   [master,'lowpass',260,.6,.295,.607],[master,'bandpass',710,.65,.068,.922]
  ]){
   const s=source(noise,filter(bus(p,gain),type,hz,q))
   s.loop=true;s.playbackRate.value=speed;s.start()
  }
 }
 function splash(freq,volume,pan,length){
  if(!playing||ctx.state!=='running')return
  const time=ctx.currentTime,lr=ctx.createStereoPanner()
  lr.pan.value=pan;lr.connect(steps)
  const env=bus(lr,0)
  env.gain.linearRampToValueAtTime(volume,time+.006)
  env.gain.exponentialRampToValueAtTime(.0001,time+length)
  const f=filter(env,'bandpass',freq,5.2),s=source(noise,f)
  f.frequency.exponentialRampToValueAtTime(freq*1.53,time+.06)
  s.start(time,Math.random()*3,length+.02)
  s.onended=()=>lr.disconnect()
 }
 function drops(){
  if(!playing)return
  splash(800+Math.random()*1720,(under?.65:.4)*(.3+.7*wet),Math.random()*1.82-.91,.13)
  timeout=setTimeout(drops, (91+Math.random()**2*880)*(wet<.5?3:1))
 }
 return {
  get on(){return playing},
  async toggle(){
   if(!ctx)init()
   await ctx.resume()
   playing=!playing
   master.gain.setTargetAtTime(playing?.73:0,ctx.currentTime,.065)
   clearTimeout(timeout)
   if(playing)drops()
   return playing
  },
  suspend(){if(ctx)ctx.suspend()},
  resume(){if(playing)ctx.resume()},
  hear(covered,damp,distance){
   under=covered;wet=damp
   if(!playing)return
   const volume=(under?.33:.83)*(.061+.94*wet)
   if(rain.target!==volume){
    rain.target=volume;rain.gain.setTargetAtTime(volume,ctx.currentTime,.26)
   }
   walking+=distance
   if(walking>.286){walking%=.286;splash(385+Math.random()*265,.73,Math.random()*.6-.3,.108)}
  }
 }
}
