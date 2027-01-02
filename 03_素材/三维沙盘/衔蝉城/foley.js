// Tiny offline foley synthesizer. Only started by the sound button.
// The resonant knock comes from the frame, the noise from wood on wood.
export function foley(button,windowHearing){
 let ctx,bus,noise,enabled=false,hushed=false
 let street,screen,air,listener
 // 楼下石巷的风从木窗进来，关窗仍能隐约听见巷子。
 function update(){
  clearTimeout(listener)
  if(!ctx)return
  const audible=enabled&&!hushed&&!document.hidden
  bus.gain.value=audible?.71:0
  if(!audible||!windowHearing)return
  const {distance,opening,rain=0}=windowHearing()
  const near=Math.max(0,1-distance/11)
  const set=(param,value)=>param.setTargetAtTime(value,ctx.currentTime,.075)
  set(screen.frequency,360+opening*1850+rain*1550)
  set(street.gain,.27+.73*opening)
  set(air.gain,.094*rain+.066*near*(.86+.14*Math.sin(ctx.currentTime*1.23)))
  listener=setTimeout(update,100)
 }
 let output
 const Audio=window.AudioContext||window.webkitAudioContext
 if(!Audio)button.hidden=true
 function voice(f,duration,level,start,friction=false,pan=0){
  const src=friction?ctx.createBufferSource():ctx.createOscillator()
  const gain=ctx.createGain(),time=ctx.currentTime+start
  if(friction){
   src.buffer=noise
   const filter=ctx.createBiquadFilter()
   filter.type='bandpass';filter.frequency.value=f;filter.Q.value=1.7
   src.connect(filter).connect(gain)
  }else{
   src.type='sine'
   src.frequency.setValueAtTime(f,time)
   src.frequency.exponentialRampToValueAtTime(f*.83,time+duration)
   src.connect(gain)
  }
  if(ctx.createStereoPanner&&pan){
   const stereo=ctx.createStereoPanner()
   stereo.pan.value=pan
   gain.connect(stereo).connect(output)
  }else gain.connect(output)
  gain.gain.setValueAtTime(0,time)
  gain.gain.linearRampToValueAtTime(level,time+(friction?duration*.2:.004))
  gain.gain.exponentialRampToValueAtTime(.0001,time+duration)
  src.start(time)
  src.stop(time+duration+.005)
 }
 function tap(start,f,level,pan){
  voice(f,.092,level,start,false,pan)
  voice(f*2.46,.043,.31*level,start,false,pan)
  voice(1740,.15,level,start,true,pan)
 }
 function sound(name){
  if(!enabled||hushed||document.hidden)return
  output=name==='cart'?street:bus
  if(name==='paw')return tap(0,228+Math.random()*52,.062)
  if(name==='pick')return tap(.12,790,.085)
  if(name==='rub'){
   voice(1460,.26,.46,0,true)
   voice(980,.24,.41,.22,true)
   return
  }
  if(name==='cart'){
   // A basket stops by the stairs. The other recedes down the lane.
   for(let i=0;i<10;i++)tap(i*.092,149+i%2*21,.045,-.68+i*.063)
   tap(.96,104,.145)
   for(let i=0;i<23;i++)tap(1.13+i*.081,172-i*1.4,.063*(1-i/23),-.25+.05*i)
   return
  }
  const jam=name==='jam'
  for(let j=0;j<(jam?4:7);j++)voice(520+j*42,.217,.26,j*.086,true)
  if(jam){
   voice(684,.14,.091,.34)
   voice(699,.081,.057,.36)
   tap(.43,229,.099)
  }else tap(.682,name==='close'?182:283,.127)
 }
 button.onclick=async()=>{
  if(!ctx){
   ctx=new Audio()
   bus=ctx.createGain();bus.connect(ctx.destination)
   noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
   const samples=noise.getChannelData(0)
   for(let j=0;j<samples.length;j++)samples[j]=Math.random()*2-1
   street=ctx.createGain();screen=ctx.createBiquadFilter()
   screen.type='lowpass'
   street.connect(screen).connect(bus)
   air=ctx.createGain();air.gain.value=0
   const wind=ctx.createBufferSource()
   wind.buffer=noise;wind.loop=true
   wind.connect(air).connect(street);wind.start()
  }
  enabled=!enabled
  update()
  button.setAttribute('aria-pressed',String(enabled))
  button.classList.toggle('on',enabled)
  button.title=button.ariaLabel=enabled?'关声音':'听城里的声音'
  if(enabled){await ctx.resume();sound('pick')}
 }
 document.addEventListener('visibilitychange',update)
 sound.quiet=on=>{hushed=on;update()}
 return sound
}
