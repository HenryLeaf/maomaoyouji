import * as T from 'three'
import {tea} from './rooms.js'

// The groove, the screen and the splinter are separate parts. The corner
// of the screen rides up when it meets the splinter, then falls back.
export function teaWindow(scene,kit,storage=()=>globalThis.sessionStorage){
 const key='nan.v1.衔蝉城.香盏肆南窗'
 // 只有推到底才算修好。离开时还卡着的窗，回来仍得修。
 function remember(){
  try{storage()?.setItem(key,stage===5?'opened':'closed')}catch{}
 }
 const b=tea.x,n=tea.north-2.71,h=tea.floor+3.04+.709
 const dark=0x693518,cedar=0xa35427
 for(let j=0;j<2;j++){
  const d=1.94-j*.65
  kit.box(b-.965,n+2.56,h-.609+.189*j,1.62-.21*j,.19,d,j?cedar:dark)
  if(j)for(let i=0;i<12;i++)kit.box(b-.966+(i-5.5)*.11,n+2.56,h-.311,.107,.022,1.25,i%3?0xbb8845:0xe5b86a)
  kit.box(b-.98,n+1.173+.088*j,h+.018,2.37,.036,.029,dark)
 }
 const group=new T.Group()
 scene.add(group)
 group.position.set(b,h,-n)
 const geometry=new T.BoxGeometry()
 function wood(parent,x,n,z,w,l,d,color){
  const piece=new T.Mesh(geometry,new T.MeshLambertMaterial({color}))
  piece.position.set(x,z,-n)
  piece.scale.set(w,l,d)
  parent.add(piece)
  return piece
 }
 const leaf=new T.Group()
 group.add(leaf)
 for(const side of [-1,1]){
  wood(leaf,side*1.06,0,1.09,.098,2.18,.13,dark)
  wood(leaf,0,0,1.09+side*1.037,2.12,.105,.124,cedar)
  wood(leaf,0,0,1.09+side*.673,2.12,.062,.111,cedar)
 }
 for(let j=-5;j<=5;j++)wood(leaf,j*.176,0,1.09,.03,2.062,.053,dark)
 for(let j=-1;j<=1;j++)wood(leaf,0,0,1.09+j*.325,2.06,.043,.062,dark)
 // The runner goes across the deep sill, with a handle at the front.
 wood(leaf,-.99,.62,.043,.137,.087,1.24,cedar)
 wood(leaf,-.99,1.188,.118,.11,.172,.058,dark)
 wood(leaf,-.99,1.19,.203,.164,.032,.069,0xdba55c)
 const chip=wood(group,-1.056,1.22,.034,.217,.034,.04,0xffc462)
 const tool=wood(group,-.93,1.22,.086,.32,.054,.076,0xd49046)
 const fray=wood(group,-1.03,1.222,.029,.22,.032,.042,0xb7783d)
 const labels=['试推南窗','挑出湿木刺','顺着木纹磨','再磨一回','再推一次','把窗拉回来','推开南窗']
 let stage=0,action=-1,t=0,offset=0
 function pose(x,lift=0){
  offset=x
  leaf.position.set(-1.075+1.94*x,lift,-.115)
  leaf.rotation.z=-lift*.41
 }
 function update(){
  const p=t*t*(3-2*t)
  if(action===0){
   const bump=Math.max(0,1-Math.abs(t-.78)*5)
   pose(.461*Math.min(1,p*1.19)+.025*bump,bump*.033)
  }
  if(action===1){
   chip.position.y=.041+.23*p
   chip.position.x=-1.056-.17*p
   chip.rotation.z=.59+1.8*p
  }
  if(action===2||action===3){
   tool.position.x=-1.05+.255*Math.sin((t-.25)*Math.PI*2)
   tool.position.y=.065+.086*(1-Math.sin(t*Math.PI))
   fray.scale.y=.032*Math.max(.001,1-(action-2+p)*.5)
  }
  if(action===4)pose(.461+.539*p)
  if(action===5)pose(1-p)
  if(action===6)pose(p)
 }
 function advance(dt,instant){
  if(action<0)return false
  t=instant?1:Math.min(1,t+dt/(action===0?.53:action<4?.48:.76))
  update()
  if(t===1){
   stage=action===6?5:action+1
   if(stage>=5)remember()
   action=-1
   tool.visible=false
   chip.visible=stage<2
   fray.visible=stage<4
  }
  return true
 }
 function start(sound,instant){
  if(action>=0)return
  action=stage;t=0
  tool.visible=action===2||action===3
  sound(['jam','pick','rub','rub','slide','close','slide'][action])
  advance(0,instant)
 }
 try{
  const saved=storage()?.getItem(key)
  if(saved==='opened'||saved==='closed'){
   stage=saved==='opened'?5:6
   chip.visible=fray.visible=false
  }
 }catch{}
 pose(stage===5?1:0)
 chip.rotation.z=.59
 tool.visible=group.visible=false
 return {advance,start,group,get label(){return action<0?labels[stage]:['窗角抬了一下','湿木刺','顺着木纹','顺着木纹','推到头','拉回','推到头'][action]},
  get busy(){return action>=0},get offset(){return offset}}
}
