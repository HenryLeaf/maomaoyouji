import * as T from 'three'
import {X,Y,Z} from './snowline.js'

// Flakes wrap in a world-aligned volume, rather than moving with the display.
// The near-ground band is blown along the lane. The overhang shelters the porch.
export function snowWeather(parent,render,nap,soft){
 const clock={value:0},gust={value:0},snow={value:0},home={value:new T.Vector3(X,Y,Z)}
 let seed=514
 const points=new Float32Array(14000*3)
 for(let i=0;i<points.length;i++)points[i]=(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.BufferAttribute(points,3))
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock,gust,snow,home},
 vertexShader:`uniform float clock,gust,snow;uniform vec3 home;
 varying float alpha;
 void main(){
  vec3 r=position;
  float t=clock,phase=r.z*91.,wind=gust*(5.+2.*sin(1.8*t));
  vec3 span=vec3(32.,18.,32.);
  vec3 p=r*span+vec3(.27*sin(t+phase)+.32*t+gust*(5.*t-1.1*cos(1.8*t)), -t*(.56+r.x*.76),.28*cos(phase+t*.6));
  p=mod(p-cameraPosition+.5*span,span)-.5*span+cameraPosition;
  if(gust>.5&&r.y<.29)p.y=(cameraPosition.z< -700.?0.:home.y)+.031+.55*r.y*(1.+sin(phase+4.*t))+.012*wind;
  vec3 q=p-home;
  bool dry=abs(q.x)<4.3&&abs(q.z+6.)<3.79&&q.y<4.6;
  alpha=dry?0.:snow*(1.-smoothstep(10.,16.,distance(p,cameraPosition)))*(.48+r.z*.5);
  vec4 eye=viewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*eye;
  gl_PointSize=clamp((8.+15.*r.x)/max(.6,-eye.z),1.,9.);
 }`,
 fragmentShader:`varying float alpha;uniform float gust;
 void main(){
  vec2 d=gl_PointCoord-.5;d.y=(d.y-.16*d.x*gust)*(1.+gust);
  gl_FragColor=vec4(.88,.94,1.,alpha*(1.-smoothstep(.13,.5,length(d))));
 }`})
 const flakes=new T.Points(geom,mat)
 flakes.frustumCulled=false;parent.add(flakes)
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64
 const c=canvas.getContext('2d'),g=c.createRadialGradient(32,32,1,32,32,32)
 g.addColorStop(0,'#fff');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(0,0,64,64)
 const map=new T.CanvasTexture(canvas)
 const wisps=Array.from({length:32},()=>{
  const p=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}))
  parent.add(p);return p
 })
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 let paused=false,active=false,last=0,frame=0,where=-1
 function pose(){
  const t=clock.value+.49
  nap(where===69?t:0)
  wisps.forEach((p,i)=>{
   const breath=i<5,moon=where===70,blown=where===66&&gust.value>0
   const f=breath?(t+2.8-i*.083)%2.8:((t+6.8-i*.029)%6.8)/2.4
   p.visible=f<1&&(breath?where===65:moon||blown||where===65&&gust.value>0)
   if(!p.visible)return
   const r=breath?.14+.53*f:.23+f*.96
   p.scale.setScalar(r)
   p.material.opacity=(breath?.19:.49)*Math.sin(Math.PI*f)
   if(breath)p.position.set(X+.20-.39*f,Y+.84+.31*f,Z-2.53+.26*f)
   else if(moon||blown){
    const drift=gust.value*4*f
    p.position.set(X+(moon?60.5:48.3)+.16*Math.cos(14*i)+f*Math.sin(i)+drift,
     Y+4.5-4.45*f*f,(moon?Z-3:Z-5)+1.1*Math.sin(i))
   }
   else p.position.set(X-6+f*12,Y+.05+.27*Math.sin(i)**2,Z-.41+Math.sin(i*7))
  })
 }
 function tick(now){
  frame=0
  if(!active||paused||reduce.matches||document.hidden)return
  if(now-last>42){
   clock.value+=Math.min(.12,(now-last)/1000);last=now
   pose();render()
  }
  frame=requestAnimationFrame(tick)
 }
 function wake(){if(!soft&&!frame&&active)frame=requestAnimationFrame(tick)}
 document.addEventListener('visibilitychange',wake)
 reduce.addEventListener('change',wake)
 return {
  pause(v){paused=v;wake()},
  set(i,kind,winter){
   where=winter?i:-1
   gust.value=Number(kind==='wind')
   snow.value=Number(winter&&(gust.value||kind==='snow'))
   flakes.visible=!!snow.value
   active=flakes.visible||where===65||where===69||where===70
   pose();wake()
  }
 }
}
