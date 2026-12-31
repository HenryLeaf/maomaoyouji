import {section,islands,settlement} from './basin.js'
import {berths} from './vessels.js'
const {PI,sin,cos,abs,exp}=Math
export const waters=[
  {name:'平水',y:0,trip:'搭渡船',note:'渡船从老城的短埠出发，往商埠去。'},
  {name:'冬桥',y:-2.48,trip:'走冬桥',note:'水退了，沿着脚印就能走去对岸。'},
  {name:'春涨',y:-1.04,trip:'绕浅滩',note:'江水先漫过一道低沟。直路断了，船绕道北侧。'}
]
export const channel=x=>sin(x*.054)*3+cos(x*.081)*1.5
export const pools=[[-67,8,2,1.55],[-23,-8,3,1.6],[21,8,2.4,2],[-108,-8,2,1.6]]
export function bed(x,z){
  const {w,crest}=section(x)
  let h=crest-2.8*abs((z-channel(x))/w)**3
  for(const [u,v,a,b] of pools)h-=2.4*exp(-(((x-u)/a)**2+((z-v)/b)**2)*1.4)
  return h
}
// 主渡向西。冬水退后，两头的踏步从岸上接到石床。
export const dockEast=67,dockWest=-144
export function steps(x){
  const z=channel(x),y=bed(x,z),ramp=Math.max(0,1-Math.min(x-dockWest,dockEast-x)/8)
  return [x,y+ramp*(3-y),z*(1-ramp)]
}
export const sailing=t=>Math.max(0,Math.min(1,(t-.045)/.91))
export function crossing(w,t){
  if(w===1)return steps(dockEast-(dockEast-dockWest)*t)
  const {x:[a,b],z}=berths[w],u=sailing(t)
  return [a+(b-a)*u,waters[w].y,z+(w===0?1.8:-16)*sin(PI*u)**2]
}
// 近埠沿用看猫视角和其相对布局，朝向随东西两岸对调。
export const quayScale=.4
export const quayOrigin=s=>[s<0?dockEast:dockWest,3-quayScale*4,0]
export function quayPoint(x,y,z){
  const [u,h]=quayOrigin(Math.sign(x))
  return [u-(x-Math.sign(x)*65)*quayScale,h+y*quayScale,-z*quayScale]
}
const {bank}=settlement(2)
export const nap=[islands[2].x-5.25,islands[2].z+bank+9]
export const views=[
  {title:'江心群岛',area:'合水州 · 六岛',eye:[-498,1280,1910],aim:[210,0,183],fov:53,note:'长须江在这里展宽成盆，清水江从西南来。上游是商埠，下游是山城。'},
  {title:'老城',area:'下游 · 82.26 公顷 · 约四千户',eye:[79,235,681],aim:[500,82,65],fov:46,pin:[505,141,0],note:'树冠伸过了邻家的瓦。熟路的猫从屋脊上走，少绕好几道弯。'},
  {title:'屋顶晒台',area:'老城',eye:quayPoint(-89.4,13.08,24.8),aim:quayPoint(-84,12.1,22.6),fov:56,note:'晒台挨着宽屋脊，也有几家，特意在中间空出一截。'},
  {title:'临江低窗',area:'老城',eye:quayPoint(-69.75,6.46,4.4),aim:quayPoint(-59,4.54,4.1),fov:63,note:'窗沿刚好搁得下下巴。',seasonal:true},
  {title:'内湾渡口',area:'两岛之间',eye:[-31,71,152],aim:[-40,0,0],fov:55,pin:[-40,2,0],note:'',seasonal:true},
  {title:'石窝',area:'冬桥',eye:[-70.8,.68,10.5],aim:[-67.97,-1.77,8.1],fov:49,water:1,note:'同一个水窝，两岸的猫叫了许多年，叫的却是两个名字。'},
  {title:'篝火宴',area:'长夜月最后一天',eye:[-41.8,1.05,6.4],aim:[-38,-.81,4.5],fov:56,water:1,light:2,note:'一堆火旁讲一个故事。再往前走几步，又能听见另一个。'},
  {title:'商埠',area:'上游 · 32.90 公顷 · 约 1,800 户',eye:[-823,174,-389],aim:[-471,10,-63],fov:54,pin:[-403,20,-5],note:'货栈朝着江，沿长檐拐进侧巷，就是住家的门。'},
  {title:'逛船',area:'商埠长檐',eye:quayPoint(58.1,5.56,28.7),aim:quayPoint(64,4.47,23.2),fov:53,water:0,note:'发腮月逛船。岸上还有一条换物街，只拿东西换东西。'},
  {title:'西北小岛',area:'上游',eye:[-1030,62,-634],aim:[-934,4,-802],fov:42,pin:[-934,12,-802],note:'二十户，屋后是树林。'},
  {title:'街岛',area:'一条街的岛 · 四十三户',eye:[-526.8,4.97,834.14],aim:[-522.8,4.41,834.14],fov:49,pin:[-386,9,834],note:'两列门都朝街开，屋后几步就是江。站在街口看得见街尾的水。'},
  {title:'东南小岛',area:'下游',eye:[1180,49,510],aim:[1120,5,652],fov:43,pin:[1120,12,652],note:'二十户共用一座埠头。'},
  {title:'江盆',area:'合水口',eye:[-1280,2960,2200],aim:[40,0,255],fov:50,note:'北岸岩岬，南岸浅滩。两路水绕过岛岸，向下游渐渐交融。'},
  {title:'一人岛',area:'江心 · 那一户',eye:[1588,20,-297],aim:[1625,4,-339],pin:[1625,12,-339],fov:45,light:1,note:'一棵树，一间屋，一条船。离最近的邻岛也远。'},
  {title:'等船的猫',area:'老城 · 短埠',eye:quayPoint(-49.5,5.2,-.55),aim:quayPoint(-54.3,4.12,-4.1),fov:48,water:0,note:'木埠上有猫望着江，也有猫趴在后面等。'},
  {title:'荫下小睡',area:'西北小岛 · 船头',eye:[nap[0]-3.2,1.63,nap[1]+1.81],aim:[nap[0]-1.43,.61,nap[1]+.58],fov:45,water:0,note:'船停在树荫底下，连岸也不用上。'},
  {title:'两江合流',area:'两江城水路图',eye:[100,4150,321],aim:[100,0,90],fov:54,light:0,note:'长须江自西向东，清水江从西南来。两座大岛的外侧，货船照常通行。'},
  {title:'坡巷',area:'老城',eye:[469.53,76.37,119.5],aim:[475,73.06,121.22],fov:62,note:'沿石阶下坡，树院在左手边。'},
  {title:'屋脊小路',area:'老城',eye:[610.88,63.09,281.69],aim:[615.72,62.28,281.38],fov:60,note:'两家屋脊之间搭了一段窄板。右边看得见江。'},
  {title:'帆下铺面',area:'商埠',eye:[-441.88,13.18,74.74],aim:[-436.29,12.89,75.39],fov:62,note:'过了两家铺面共用的旧帆，往旁边的小巷拐。'},
  {title:'栈房水巷',area:'商埠',eye:[-673.26,1.26,86.08],aim:[-668,.64,87.6],fov:64,water:0,note:'浮埠跟着船一起升降。上面的木廊只跨这条水巷。'},
  {title:'街尾树院',area:'街岛',eye:[-291.98,4.59,833.55],aim:[-289.21,4.39,831.9],fov:62,note:'街的两侧各空出一块树院，从这里也能看见江。'}
]
