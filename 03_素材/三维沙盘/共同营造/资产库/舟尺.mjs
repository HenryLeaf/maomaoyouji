import {body as measures} from '../世界.js'
// 《南国底层器物设定》§1、§2、§9。沙盘和表格一律用米。
// 舱深自龙骨底量起，舷顶与内甲板之间留一道低挡沿。
export const standardCat={shoulder:measures.shoulder,length:measures.length,seated:.315}
export const gangway=measures.gangway
export const vessels={
  skiff:measures.skiff,
  ferry:measures.ferry,
  passenger:{...measures.passenger,cabin:.85,door:.6,headroom:.55},
  cargo:{...measures.cargo,mast:6}
}
export const deck=kind=>vessels[kind].depth-vessels[kind].draft-.05
export const pierHeight=deck('ferry')+.05
export const skiffLoad={...vessels.skiff,...measures.hydrostatics.小渔舟}
