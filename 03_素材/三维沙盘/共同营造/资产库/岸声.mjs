// 水拍桩脚。近岸时按听点距离衰减，左右随镜头转动。共用旅途开关与暂停。
export function shoreSound(T,camera,boats){
 let update=()=>{}
 function attach(ctx){
  const buffer=ctx.createBuffer(1,ctx.sampleRate*11,ctx.sampleRate)
  const wave=buffer.getChannelData(0)
  for(let i=0;i<wave.length;i++){
   const t=2*Math.PI*i/wave.length
   wave[i]=(Math.random()*2-1)*(.26+.18*Math.sin(8*t)+.11*Math.sin(17*t))*(1-Math.cos(t))
  }
  const delta=new T.Vector3(),inverse=new T.Quaternion()
  const taps=boats.map(({x,z},i)=>{
   const pos=new T.Vector3(x,0,z),src=ctx.createBufferSource(),band=ctx.createBiquadFilter()
   const gain=ctx.createGain(),pan=ctx.createStereoPanner()
   src.buffer=buffer;src.loop=true;band.type='bandpass';band.frequency.value=530+i*82;band.Q.value=1.5
   gain.gain.value=0;src.connect(band).connect(gain).connect(pan).connect(ctx.destination)
   src.start(0,i*4)
   return ()=>{
    delta.copy(pos).sub(camera.position)
    const d=delta.length()
    gain.gain.setTargetAtTime(.093/(1+(d/2.1)**2),ctx.currentTime,.09)
    pan.pan.setTargetAtTime(delta.normalize().applyQuaternion(inverse).x*.93,ctx.currentTime,.08)
   }
  })
  update=()=>{inverse.copy(camera.quaternion).invert();taps.forEach(f=>f())}
  update()
 }
 return {attach,move:()=>update()}
}
