// 东为 +x，南为 +z。所有尺寸只服务于沙盘，不换算里程。
const {sin, cos, abs, exp, hypot, PI} = Math
export const waters = [
  {name:'平水', y:2.6, trip:'搭渡船', note:'渡船从老城的短埠出发，往商埠去。'},
  {name:'冬桥', y:0, trip:'走冬桥', note:'水退了，沿着脚印就能走去对岸。'},
  {name:'春涨', y:1.12, trip:'绕浅滩', note:'江水先漫过一道低沟。石头还在，直路断了。'}
]
export const islands = [
  {x:-198, z:0, rx:133, rz:191, side:-1},
  {x:177, z:0, rx:112, rz:164, side:1}
]
export function coast(i,a) {
  const k = i.side, lobe = 1 + .061*sin(3*a+k)+.045*cos(5*a)+.027*sin(8*a-k)+.014*cos(13*a)
  let x = i.x + cos(a)*i.rx*lobe
  const z = i.z + sin(a)*i.rz*lobe
  if (k*cos(a)<-.6) {
    // 近渡口留出相向的两段石岸。
    const f = Math.min(1,Math.max(0,(abs(z)-38)/41))
    x = 65*k + (x-65*k)*f*f*(3-2*f)
  }
  return [x,z]
}
export const channel = x => 4*sin(x*.072)*cos(x*PI/130) + 1.9*sin(x*.16)
export const pools = [[-27,8,4,3.3],[12,-7,5.8,3.2],[33,5,3,4],[-47,-6,4,2]]
// 同一片起伏的岩床。低处的横沟在春水先漫过，凹进石地的水窝留到冬季。
export function bed(x,z) {
  const edge = abs(z-channel(x)), width = 13 + 3*cos(x*.16) + 2*sin(x*.32+z*.22)
  const bank = Math.max(0,(abs(x)-54)/11)
  let h = 1.52 + .17*sin(.37*x+z*.31) + .12*cos(.7*z-.18*x)
  h -= 1.21*exp(-(((x+6+sin(z*.42)*1.8)/3.5)**2))
  for (const [u,v,w,d] of pools) h -= 2.9*exp(-(((x-u)/w)**2+((z-v)/d)**2)*1.4)
  return h + bank*(4-h) - Math.max(0,edge-width)*.51
}
// 渡船靠短埠外侧。春水时试绕北端，冬天走坡，船留外汊。
export function crossing(water,t) {
  const x = (t*2-1)*(water===1?65:49)
  if (water===1) return [x,bed(x,channel(x)),channel(x)]
  return [x,waters[water].y,water===2?-33-11*sin(PI*t):1.6*sin(2*PI*t)]
}
export function nearMainland(x,z) {
  return islands.some(i=>{
    const [u,v] = coast(i,Math.atan2(z/i.rz,(x-i.x)/i.rx))
    return hypot(x-i.x,z) < hypot(u-i.x,v)+16
  })
}

export const views = [
  {title:'江心群岛', area:'合水州', eye:[-22,186,293], aim:[0,0,-10], fov:48, note:'清水江在这里汇入长须江。隔着一江帆影，两岸都是街坊。'},
  {title:'老城',area:'大岛',eye:[-18,70,82],aim:[-146,12,0],fov:52,pin:[-142,24,-8],note:'树冠伸过了邻家的瓦。熟路的猫从屋脊上走，少绕好几道弯。'},
  {title:'屋顶晒台',area:'老城',eye:[-89.4,13.08,24.8],aim:[-84,12.1,22.6],fov:56,note:'晒台挨着宽屋脊，也有几家，特意在中间空出一截。'},
  {title:'临江低窗',area:'老城',eye:[-69.75,6.46,4.4],aim:[-59,4.54,4.1],fov:63,note:'窗沿刚好搁得下下巴。',seasonal:true},
  {title:'内湾渡口',area:'两岛之间',eye:[-38,29,65],aim:[-5,1,0],fov:55,pin:[0,3,2],note:'',seasonal:true},
  {title:'石窝',area:'冬桥',eye:[-34.9,4.97,14],aim:[-28.6,.82,8.33],fov:52,water:1,note:'同一个水窝，两岸的猫叫了许多年，叫的却是两个名字。'},
  {title:'篝火宴',area:'长夜月最后一天',eye:[-6,6,10],aim:[2,1.3,6],fov:57,water:1,light:2,note:'一堆火旁讲一个故事。再往前走几步，又能听见另一个。'},
  {title:'商埠',area:'小一些的大岛',eye:[-16,52,113],aim:[123,10,4],fov:51,pin:[132,24,19],note:'货栈朝着江，沿长檐拐进侧巷，就是住家的门。'},
  {title:'逛船',area:'商埠长檐',eye:[58.1,5.56,28.7],aim:[64,4.47,23.2],fov:53,water:0,note:'发腮月逛船。岸上还有一条换物街，只拿东西换东西。'},
  {title:'巨树岛',area:'散岛',eye:[-35,16,-192],aim:[-75,10,-245],fov:51,pin:[-75,27,-245],note:'枝叶一直伸到水上。船泊在荫里，猫就睡在船上。'},
  {title:'一条街的岛',area:'散岛',eye:[39,6.04,-249.9],aim:[50,4.47,-250],fov:49,pin:[85,10,-250],note:'两列门都朝街开，屋后几步就是江。站在街口看得见街尾的水。'},
  {title:'芦苇岛',area:'静水',eye:[-51,9,239],aim:[-69,3,220],fov:47,pin:[-69,5,220],note:'从江面望去，只有一大丛苇子和倒影。'},
  {title:'消失岛',area:'浅滩',eye:[81,16,206],aim:[87,1,175],fov:48,pin:[87,2,175],water:1,note:'这块石滩，年年露出来的大小都不同。'},
  {title:'那一户',area:'江心',eye:[389,35,301],aim:[465,5,218],fov:43,light:1,note:'一棵树，一间屋，一条船。离最近的邻岛也远。'},
  {title:'等船的猫',area:'老城 · 短埠',eye:[-49.5,5.2,-.55],aim:[-54.3,4.12,-4.1],fov:48,water:0,note:'木埠上有猫望着江，也有猫趴在后面等。'},
  {title:'荫下小睡',area:'巨树岛 · 船头',eye:[-69,5.07,-232.9],aim:[-64.9,3.88,-235.4],fov:48,water:0,note:'船停在树荫底下，连岸也不用上。'},
  {title:'两江合流',area:'两江城水路图',eye:[0,1000,330],aim:[0,0,0],fov:55,light:0,note:'长须江自西向东，清水江从西南来。两座大岛的外侧，货船照常通行。'}
]
