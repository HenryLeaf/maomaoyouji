// 借听风的总开关和时钟。关声、暂停或切到后台时丢弃尾音，不在回来时补放。
export function closeSounds(){
 let ctx,grain,active=false,last=-1
 const voices=new Set()
 function attach(audio){
  ctx=audio
  grain=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
  const data=grain.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  return on=>{
   active=on
   if(!on){
    for(const source of voices)source.stop()
    voices.clear()
    last=-1
   }
  }
 }
 function play(kind,point,camera){
  if(!active||document.hidden||ctx.currentTime-last<.11)return
  const delta=point.clone().sub(camera.position)
  const distance=delta.length()
  const strength=1/(1+(distance/(kind==='bowl'?8:2))**2)
  if(strength<.025)return
  const pan=delta.normalize().applyQuaternion(camera.quaternion.clone().invert()).x
  last=ctx.currentTime
  const pitch=.94+Math.random()*.12
  function pulse(t,f,d,v,friction=false,lift=1){
   const time=last+t,volume=ctx.createGain()
   const src=friction?ctx.createBufferSource():ctx.createOscillator()
   if(friction){
    const filter=ctx.createBiquadFilter()
    filter.type='bandpass';filter.frequency.value=f*pitch;filter.Q.value=1.1
    src.buffer=grain;src.connect(filter).connect(volume)
   }else{
    src.frequency.setValueAtTime(f*pitch,time)
    src.frequency.exponentialRampToValueAtTime(f*pitch*lift,time+d)
    src.connect(volume)
   }
   if(ctx.createStereoPanner){
    const stereo=ctx.createStereoPanner()
    stereo.pan.value=pan
    volume.connect(stereo).connect(ctx.destination)
   }else volume.connect(ctx.destination)
   volume.gain.setValueAtTime(0,time)
   volume.gain.linearRampToValueAtTime(v*strength,time+(friction?d*.16:.003))
   volume.gain.exponentialRampToValueAtTime(.00001,time+d)
   voices.add(src)
   src.onended=()=>{voices.delete(src);src.disconnect();volume.disconnect()}
   if(friction)src.start(time,Math.random()*.65)
   else src.start(time)
   src.stop(time+d)
  }
  if(kind==='water'){
   pulse(0,1480,.162,.09,true)
   pulse(.024,602,.061,.022,false,1.58)
   pulse(.088,1090,.045,.009,false,1.41)
  }else if(kind==='curl'){
   // 刨花第一次、第二次落回地面的时刻，和木作铺里的三次起伏同相。
   pulse(0,2630,.23,.095,true)
   pulse(1.6/3,1940,.114,.058,true)
   pulse(3.2/3,2300,.096,.025,true)
  }else if(kind==='bowl'){
   pulse(0,528,.17,.076,true)
   pulse(.068,1167,.23,.022)
   pulse(.069,2790,.115,.007)
   pulse(.18,1148,.12,.009)
  }
 }
 return {attach,play}
}
