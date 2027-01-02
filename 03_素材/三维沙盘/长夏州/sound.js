import {inside} from './riverhomes.js'
import {shoreAt,clearRiver,halfWidth,lake,mill} from './waterways.js'
// 只在开声后合成。旅途接 windProfile 时由它管 M、暂停和切后台。
const {sin,PI,random,hypot,max,abs}=Math
const near=(d,r)=>1/(1+(d/r)**2)

// 水退回石缝时，许多短短的气泡声相叠。高的短些，低的留得久些。
function ripples(ctx){
 const rate=24000,buf=ctx.createBuffer(2,rate*17,rate)
 const pulse=Float32Array.from({length:1024},(_,i)=>{
  const t=i/1024
  return t*(1-t)**4*10*sin(22*PI*t*(1+.04*t))
 })
 for(let ch=0;ch<2;ch++){
  const data=buf.getChannelData(ch)
  for(let i=0;i<data.length;i++)data[i]=.38*(random()-.5)
  for(let j=0;j<1380;j++){
   const start=Math.floor(random()*data.length),hz=320*7**random()
   const length=rate*11/hz,amp=.065+.21*random()
   for(let k=0;k<length;k++)data[(start+k)%data.length]+=amp*pulse[Math.floor(k/length*1024)]
  }
 }
 return buf
}

export function summerSound(){
 let room,timber,paper,reed,little,windBell,lastDay=-Infinity,nextLap=0,splash=0
 let ctx,master,wind,leaves,water,insects,enabled=false,standalone=false
 let last=-Infinity,still=0,px,pz
 const frogs=[[44,40,423],[28,31,506],[32,47,372]].map(([x,z,hz])=>({x,z,hz}))

 function init(audio){
  ctx=audio
  master=ctx.createGain()
  master.gain.value=0
  room=ctx.createBiquadFilter()
  room.type='lowpass'
  room.Q.value=-4
  master.connect(room).connect(ctx.destination)
  const air=ctx.createBuffer(2,24000*4,24000)
  for(let ch=0;ch<2;ch++){
   const data=air.getChannelData(ch)
   for(let i=0;i<data.length;i++)data[i]=1.5*(random()-.5)
  }
  // 共用两路独立的气流，错开起点、速度。水贴岸才听得出一阵阵的小浪。
  function band(hz,q,rate,buffer=air){
   const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),vol=ctx.createGain()
   src.buffer=buffer;src.loop=true;src.playbackRate.value=rate
   filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q
   vol.gain.value=0
   const pan=ctx.createStereoPanner()
   src.connect(filter).connect(vol).connect(pan).connect(master)
   src.start(0,random()*buffer.duration)
   return (v,f,bearing=0)=>{
    pan.pan.setTargetAtTime(bearing,ctx.currentTime,.09)
    vol.gain.setTargetAtTime(v,ctx.currentTime,.14)
    filter.frequency.setTargetAtTime(f,ctx.currentTime,.21)
   }
  }
  timber=band(205,9,.45)
  paper=band(2620,1.5,.72)
  reed=band(1150,1,.71)
  wind=band(240,.92,.74)
  leaves=band(1900,1.3,.92)
  const rippled=ripples(ctx)
  water=band(810,.87,.872,rippled)
  little=band(1430,1.38,1.36,rippled)
  windBell=ctx.createStereoPanner()
  windBell.connect(master)
  insects=band(4300,54,.81)
  for(const frog of frogs){
   frog.vol=ctx.createGain()
   frog.filter=ctx.createBiquadFilter()
   frog.pan=ctx.createStereoPanner()
   frog.vol.connect(frog.filter).connect(frog.pan).connect(master)
  }
 }

 // 每一小声单独起，喉音有短促的脉冲，气息收住时音高稍落。
 function croak(frog){
  const src=ctx.createBufferSource(),rate=24000
  src.buffer=ctx.createBuffer(1,Math.floor(rate*(.19+.09*random())),rate)
  const data=src.buffer.getChannelData(0),hz=frog.hz*(.96+.08*random())
  let phase=0,pulse=0
  for(let i=0;i<data.length;i++){
   const t=i/data.length
   pulse+=2*PI*(22+8*sin(PI*t)+5*random())/rate
   phase+=2*PI*hz*(1-.16*t+.13*sin(pulse)+1.1*(random()-.5))/rate
   const throat=.16*sin(phase)+.38*sin(phase*2)+.41*sin(phase*4)+.24*(random()-.5)
   data[i]=throat*(.53+.47*sin(pulse))**2*sin(PI*t**.63)
  }
  src.connect(frog.vol)
  src.start()
  src.onended=()=>src.disconnect()
 }

 // 橘帘外只有一串小陶片。吹得动它的风到了，薄厚不同的两片先后相碰。
 function chime(level){
  for(const [hz,delay,gain] of [[1172,0,1],[2521,0,.17],[978,.103,.61],[2024,.103,.12]]){
   const t=ctx.currentTime+delay,osc=ctx.createOscillator(),vol=ctx.createGain()
   osc.frequency.value=hz
   vol.gain.setValueAtTime(0,t)
   vol.gain.linearRampToValueAtTime(level*gain,t+.004)
   vol.gain.exponentialRampToValueAtTime(.000002,t+.33)
   osc.connect(vol).connect(windBell)
   osc.start(t);osc.stop(t+.36)
   osc.onended=()=>{osc.disconnect();vol.disconnect()}
  }
 }
 function gate(on){
  if(enabled===on)return
  enabled=on
  last=-Infinity
  for(const frog of frogs){
   frog.next=null
   frog.vol.gain.setValueAtTime(0,ctx.currentTime)
  }
  if(on)master.gain.setValueAtTime(0,ctx.currentTime)
  master.gain.setTargetAtTime(on?1:0,ctx.currentTime,on ? .19 : .018)
 }
 function windProfile(frequency,volume,audio){
  volume.value=0
  init(audio)
  return gate
 }
 function set(on){
  if(!ctx&&on){init(new AudioContext());standalone=true}
  if(!ctx)return
  gate(on)
  if(standalone)return on?ctx.resume():ctx.suspend()
 }

 function update(x,z,hour,t,camera,day=t){
  if(!enabled||(t>=last&&t-last<.04))return
  // 脚步只惊动附近的蛙。停在原地等一会儿，近处会先试探着叫一声。
  if(!Number.isFinite(last)||t<last||hypot(x-px,z-pz)>.12){
   still=t;px=x;pz=z
  }
  last=t
  // 近处的水是柳根下的小汊。转过身，汊和柳梢要换边。门内向窗听，门外沿岸听。
  const shelter=inside(x,z)
  const side=(a,b)=>{
   const axis=camera?.matrixWorld.elements,u=a-x,v=b-z
   return axis ? .66*(u*axis[0]+v*axis[2])/max(1,hypot(u,v)):0
  }
  const limb=side(-36.25,-8.9),quay=side(-40,-16.9)
  const ceramic=near(hypot(x+41.31,z+9.87),2.6)
  windBell.pan.setTargetAtTime(side(-41.31,-9.87),ctx.currentTime,.08)
  const waterline=near(hypot(x+34.88,z+7.7),4.2)
  const slap=side(-34.88,-7.7)
  const town=near(hypot(x+38,z+9),16)
  const edge=abs(x+32)<10&&z> -13&&z<10?side(-32,z):side(x,clearRiver(x))
  const main=near(max(0,abs(z-clearRiver(x))-halfWidth(x)),9)
  const stream=near(abs(shoreAt(x,z)),6)
  const bank=near(max(0,shoreAt(x,z)),7)*(.16+.84*max(main,stream))
  const desk=near(hypot(x-mill[0]-24,z+39),2.4)
  const porch=near(hypot(Math.max(0,abs(x+53)-8),z+12),1.5)
  const willow=near(hypot(x+35,z+4),10)
  x-=lake[0];z-=lake[1]
  const pond=hypot(x-32,z-40)
  const shade=max(near(hypot(x+40,z-60),12),willow,near(hypot(x-21,z+18),28))
  const field=near(hypot(x+40,z-60),38)*(1-shade)*(1-bank)
  const breeze=.57+.23*sin(t*.43+x*.05)+.19*sin(t*.83+z*.13)
  if(t>nextLap){
   splash=.35+random()*.62;nextLap=t+1.42+random()*4.6
  }
  if(ceramic>.085&&day-lastDay<.75&&Math.floor((day-2.4)/17.6)>Math.floor((lastDay-2.4)/17.6))
   chime(.0054*ceramic)
  lastDay=day
  const wave=.39+.21*sin(1.36*t+1.7*sin(.47*t))+.125*sin(3.82*t)+.068*sin(5.49*t)
  const wash=splash*Math.max(0,Math.sin(t*1.87+.87*Math.sin(t*.71)))**3
  const wall=Math.max(shelter,0,Math.min(1,(19.21-x)/1.15,(x-16.45)/.39,(31.48-z)/.24,(z-28.52)/.24))
  const bamboo=near(hypot(x-14,z-30),3.1)
  room.frequency.setTargetAtTime(14500/(1+wall*8+desk*1.3),ctx.currentTime,.13)
  master.gain.setTargetAtTime(3.4*(1-.58*wall),ctx.currentTime,.14)
  timber(.036*(porch+main*.34)*wave**3,212+27*wave,quay)
  reed(.039*bamboo*breeze**3,1100+870*breeze)
  paper(.003*desk*breeze**2,1620+380*breeze)
  wind((1-.42*town)*(.014+.03*breeze)*(hour===3 ? .55 : 1),156+71*breeze)
  leaves((.002+.013*shade+.006*field)*breeze**2,1400+1240*breeze,limb*willow*1.42)
  water(.024*bank*(.105+wave**2),406+wave*507+193*stream,edge*1.42)
  little(.037*waterline*(.03+wash),1100+755*wash,slap*1.49)
  const evening=hour>=2
  const chirr=evening ? .13+.64*field+.26*near(pond,22) : shade*(hour===1?1:.24)
  insects(.017*chirr*(.5+.32*sin(t*1.49)+.17*sin(t*2.73))**2,evening?4490:3560)

  const axis=camera?.matrixWorld.elements,now=ctx.currentTime
  for(const frog of frogs){
   const dx=frog.x-x,dz=frog.z-z,d=hypot(dx,dz)
   const pan=axis?((dx+wall*(19-x))*axis[0]+dz*axis[2])/max(1,d):0
   const close=d<4
   if(!evening||d>38||(close&&t-still<10)){
    frog.vol.gain.setTargetAtTime(0,now,.026)
    frog.next=null
    continue
   }
   frog.vol.gain.setTargetAtTime(.088*near(d,9),now,.085)
   frog.filter.frequency.setTargetAtTime(1050+3300*near(d,10),now,.14)
   frog.pan.pan.setTargetAtTime(.72*pan,now,.08)
   if(frog.next==null){
    frog.next=t+(close ? .05 : .3+d*.09+random())
    frog.left=close?1:2
   }
   if(t>=frog.next){
    croak(frog)
    if(--frog.left)frog.next=t+.31+random()*.18
    else{
     frog.left=1+Math.floor(random()*3)
     frog.next=t+2.1+random()*4
    }
   }
  }
 }
 return {windProfile,set,update}
}
