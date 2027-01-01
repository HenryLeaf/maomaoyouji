import {trayTiming} from './household.js'
import {rackEvents} from './lodging.js'
// 离线声场。噪声经共振滤波表现水、风，木板和瓷盏由物件运动触发。
import {Vector3} from 'three'
import {span} from './life.js'
const ear=new Vector3(),tmp=new Vector3()
const {min,max,abs,hypot,sin,exp}=Math
export function hearing(eye,right,water,night,time){
  const {x,y,z}=eye
  const dist=(a,b,c)=>hypot(a-x,b-y,c-z)
  const pan=(a,b,c)=>{
    const delta=tmp.set(a-x,b-y,c-z)
    return min(.92,max(-.92,delta.dot(right)/max(.7,delta.length())))
  }
  const low=x>67.54&&x<70.1&&z> -3.14&&z<-.09
  const tea=x>183.57&&x<190.73&&z>151.1&&z<156.1
  // 临江低窗以西是水，向后退到卧席时窗洞变窄，过门槛时逐渐放开。
  const edge=min(x-67.54,70.1-x,z+3.14,-.09-z,y-3.2,4.9-y)
  const enclosed=min(1,max(0,edge/.34))
  const aperture=exp(-dist(67.57,3.88,-1.6)/.82)
  const room=tea||(abs(x+397)<3.2&&abs(z-828)<2.45)||(abs(x+279)<3.1&&abs(abs(z-834)-5.52)<2.45)
  const shade=room?1:enclosed*(1-.57*aperture)
  const indoors=room||(low&&edge>0)
  const quay=dist(66,3,-.6),porch=dist(-380,3,819),court=dist(187.15,6.2,156.1)
  const bank=exp(-min(porch,quay)/19)
  const chill=night?.69:1
  return {
    water:(1.36*bank+.85*exp(-abs(y-water)/4.7))*(1-.69*shade)*(.86+.14*sin(time*.93)),
    air:chill*(1-.56*shade)*exp(-max(y-24,0)/150)*(.68+.32*sin(.43*time+.2)),
    lowpass:2300-1710*shade,
    riverPan:porch<quay?pan(x,water,817):pan(63,water,z),
    rack:({x,z})=>({pan:pan(x,4.31,z),level:exp(-dist(x,4.31,z)/5)}),
    cloth:exp(-dist(-279.304,4.84,830.89)/1.58),clothPan:pan(-279.304,4.84,830.89),
    tea:exp(-court/3.85),door:exp(-dist(189.59,6,156.18)/3.2),
    teaPan:pan(187,6,156.38),doorPan:pan(189.59,6,156.18),
    leaf:exp(-dist(-342,4.3,834)/3),pier:bank,
    paving:porch<7||quay<12||indoors?'wood':'stone'
  }
}

export function soundscape(){
  let ctx,master,air,water,grain,enabled=false,paused=false,prev,flapWas=false,travel=0
  const last=new Vector3()
  const route=(input,output)=>{input.connect(output);return input}
  function bed(freq,Q){
    const vol=route(ctx.createGain(),master)
    vol.gain.value=0
    const pan=route(ctx.createStereoPanner(),vol)
    const filter=route(ctx.createBiquadFilter(),pan)
    filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=Q
    const buf=ctx.createBuffer(1,ctx.sampleRate*7,ctx.sampleRate)
    const data=buf.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    const source=route(ctx.createBufferSource(),filter)
    source.buffer=buf;source.loop=true;source.start()
    return {vol:vol.gain,pan:pan.pan,filter:filter.frequency}
  }
  function note(freq,strength,decay,pan,delay=0){
    if(strength<.0008)return
    const at=ctx.currentTime+delay
    const p=route(ctx.createStereoPanner(),master)
    p.pan.value=pan
    const g=route(ctx.createGain(),p)
    g.gain.setValueAtTime(0,at)
    g.gain.linearRampToValueAtTime(strength,at+.005)
    g.gain.exponentialRampToValueAtTime(.00005,at+decay)
    const osc=route(ctx.createOscillator(),g)
    osc.frequency.value=freq
    osc.start(at);osc.stop(at+decay+.015)
    osc.onended=()=>{osc.disconnect();p.disconnect();g.disconnect()}
  }
  // 接触从一小段木质摩擦开始，声源随实际碰撞方向落下，不循环播放提示声。
  function touch(freq,gain,length,pan,delay=0){
    if(gain<.001)return
    const at=ctx.currentTime+delay
    const p=route(ctx.createStereoPanner(),master)
    p.pan.value=pan
    const g=route(ctx.createGain(),p)
    g.gain.setValueAtTime(0,at)
    g.gain.linearRampToValueAtTime(gain,at+.011)
    g.gain.exponentialRampToValueAtTime(.0001,at+length)
    const f=route(ctx.createBiquadFilter(),g)
    f.type='bandpass';f.Q.value=1.86
    f.frequency.setValueAtTime(freq,at)
    f.frequency.linearRampToValueAtTime(freq*.67,at+length)
    const s=route(ctx.createBufferSource(),f)
    s.buffer=grain
    s.start(at,Math.random(),length)
    s.onended=()=>{s.disconnect();p.disconnect();g.disconnect();f.disconnect()}
  }
  function fade(){
    if(ctx)master.gain.setTargetAtTime((enabled&&!paused&&!document.hidden) ? .78 : 0,ctx.currentTime,.026)
  }
  async function toggle(){
    if(!ctx){
      ctx=new AudioContext()
      master=route(ctx.createGain(),ctx.destination)
      master.gain.value=0
      grain=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
      const data=grain.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
      air=bed(273,.89);water=bed(962,.65)
    }
    enabled=!enabled
    if(enabled)await ctx.resume()
    prev=undefined
    fade()
    return enabled
  }
  document.addEventListener('visibilitychange',fade)
  function update(camera,t,h,night,still,flap){
    paused=still
    if(!ctx||!enabled)return
    fade()
    if(paused){prev=undefined;return}
    const eye=camera.position
    ear.set(1,0,0).applyQuaternion(camera.quaternion)
    const a=hearing(eye,ear,h,night,t)
    const set=(param,v)=>param.setTargetAtTime(v,ctx.currentTime,.135)
    set(air.vol,.23*a.air+.085*a.leaf*span(t%6.4,.6,2.6,.64))
    set(air.filter,225+65*sin(t*.31)+a.leaf*371)
    set(water.vol,.115*a.water*(.89+.11*sin(t*3.571)))
    set(water.filter,a.lowpass*(.48+.13*sin(t*1.722)+.057*sin(t*5.023)))
    set(water.pan,a.riverPan*.78)
    const open=abs(flap)>.47
    for(const event of rackEvents){
      const {level,pan}=a.rack(event)
      if(event.roll){
        for(let i=0;i<5;i++)touch(405+94*sin(2.1*i),.239*level,.104,pan,.079*i)
        continue
      }
      if(event.lid){
        touch(222,.71*level,.263,pan)
        touch(141,.48*level,.294,pan,.122)
        note(108,.076*level,.342,pan,.033)
        continue
      }
      touch(646,.483*level,.24,pan)
      touch(385,.32*level,.21,pan,.063)
      note(251,.029*level,.16,pan,.015)
    }
    if(prev!=null&&t>prev&&t-prev<.72){
      const cross=(p,b)=>Math.floor((t-b)/p)>Math.floor((prev-b)/p)
      if(open&&!flapWas){
        touch(540,.45*a.door,.27,a.doorPan)
        touch(362,.37*a.door,.25,a.doorPan,.076)
      }
      if(!open&&flapWas){
        touch(372,.66*a.door,.16,a.doorPan)
        touch(769,.19*a.door,.086,a.doorPan,.075)
        note(375,a.door*.06,.14,a.doorPan)
        note(1742,a.door*.007,.29,a.doorPan,.03)
        note(2681,a.door*.007,.28,a.doorPan,.04)
      }
      const {cycle,out,served,back,home}=trayTiming
      if(cross(cycle,out)||cross(cycle,back)){
        for(let j=0;j<6;j++)touch(500+109*sin(2.7*j),a.tea*(.19+.13*sin(j*.61)),.36,a.teaPan,j*.192)
      }
      if(cross(cycle,served)||cross(cycle,home)){
        touch(426,.339*a.tea,.123,a.teaPan)
        note(283,.062*a.tea,.133,a.teaPan)
        note(964,.014*a.tea,.213,a.teaPan,.023)
        note(1761,.007*a.tea,.168,a.teaPan,.074)
      }
      if(cross(4.417,.977)){
        touch(1439,.37*a.cloth,.533,a.clothPan)
        touch(963,.26*a.cloth,.374,a.clothPan,.31)
        touch(667,.14*a.cloth,.222,a.clothPan,.576)
      }
      if(cross(6.4,2.68))note(193,.05*a.leaf,.082,0)
      if(cross(3.74,1.05)){
        const pan=a.riverPan*.9
        for(let i=0;i<4;i++)touch(430+113*sin(i*13+t),(.13+.055*sin(i))*a.pier,.32,pan,i*.117)
      }
      if(cross(5.72,2.1)){
        note(445,.009*a.pier,.43,a.riverPan)
        note(309,.013*a.pier,.49,a.riverPan,.09)
      }
      const step=last.distanceTo(eye)
      if(step>0&&step<1.1&&eye.y<15)travel+=step
      if(travel>.42){
        travel=0
        touch(a.paving==='wood'?425:925,.201,.121,.17*sin(t*9))
      }
    }
    flapWas=open;last.copy(eye);prev=t
  }
  return {toggle,update}
}
