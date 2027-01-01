import {body as measures} from '../共同营造/世界.js'
// 《南国底层器物设定》§1、§2、§9。沙盘和表格一律用米。
// 舱深自龙骨底量起，舷顶与内甲板之间留一道低挡沿。
export const standardCat={shoulder:measures.shoulder,length:measures.length,seated:.315}
export const gangway={length:1.8,width:.45,thickness:.04,tread:.09}
export const vessels={
  skiff:measures.skiff,
  ferry:measures.ferry,
  passenger:{length:6.4,width:1.8,depth:.65,draft:.25,cabin:.85,door:.6,headroom:.55},
  cargo:{length:8,width:2.1,depth:.75,draft:.35,mast:6}
}
export const deck=kind=>vessels[kind].depth-vessels[kind].draft-.05
export const pierHeight=deck('ferry')+.05
export const berths=[
  {x:[55,-132],z:-1.03,hinge:.92,sign:-1},
  null,
  {x:[58,-159],z:-59.62,hinge:-61.57,sign:1}
]
export const passengers=[
  [-.238,.89,.13,.4,0,false],[.228,.92,.87,.292,6,true],
  [-.22,-1,2.53,.382,2,false],[.24,-.98,1.63,.324,7,true]
]

// 船湾中间留给行船。两头的回转水面避开横埠，走直段与弯段的速度相同。
export function bayPassage(time){
  const west=-654,east=-565,r=3.3,span=east-west,half=span+Math.PI*r
  const d=(time*1.52-624-west)%(half*2)
  const sign=d<half?1:-1,t=d%half
  if(t<span)return {x:sign>0?west+t:east-t,z:173-sign*r,yaw:sign*Math.PI/2}
  const a=(t-span)/r
  return {x:(sign>0?east:west)+sign*r*Math.sin(a),z:173-sign*r*Math.cos(a),yaw:sign*Math.PI/2-a}
}
