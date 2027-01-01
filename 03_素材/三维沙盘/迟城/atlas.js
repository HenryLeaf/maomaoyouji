import {body as measures} from '../共同营造/世界.js'
// 米制平面。东为 x 正向，北为 z 负向，浅泽与江面标高同为 0。
// H 按《南国底层器物设定》M00 试换算，眼位沿用山下镇的近景。
export const H=measures.shoulder, eye=.32, floor=1.48
export const size={
  door:[1.55*H,2.12*H],window:[1.1*H,.98*H],sill:.5*H,
  board:[1.6*H,.5*H,.8*H],step:[.4*H,.135*H],cup:.4*H,
  boardWidth:measures.gangway.width,ferry:Object.values(measures.ferry), skiff:Object.values(measures.skiff),kitten:.7
}
export const {PI,sin,cos,abs,hypot,min,max,exp,sqrt}=Math
export const smooth=t=>(t=min(1,max(0,t)),t*t*(3-2*t))
// 渡在江岸，先走一段有草的平地。石头和下坡路都在这一道岗上。
export const ridge=[9.8,58]
export function shore(x){
 return 124+18*sin(x*.0084)+7*sin(x*.026)+2.4*sin(x*.071)+.56*sin(x*.217)
}
export const pier=shore(4)
export function lake(x,z){
 const r=hypot((x+48)/29,(z+3)/24)
 return (r-1)*25+2.85*smooth((abs(z-2)-1)/6)+(.78*sin(z*.59+x*.16)+.32*sin(z*1.3)+1.05*sin(x*.53))*smooth(abs(z-2)/7)
}
// 一片水从城西伸到正街背后，北汊探进城心。远处另有几个不相连的小泽。
const pools=[
 [-113,-29,79,44],[-174,-77,106,38],[-219,-140,58,94],
 [-65,-67,30,62],[-24,-104,60,29],[43,-122,68,18],
 [101,-149,43,35],[132,-183,23,29],[130,-217,14,18],
 [-362,-241,52,77],[-208,-511,81,33],[-111,-522,42,24],
 [612,-431,58,87],[631,-528,89,53],[667,-188,111,96],
 [592,-177,66,39],[532,-163,50,20],[513,-141,24,22],
 [314,45,72,16],[276,23,19,34],[353,33,37,22]
]
export function poolEdge(x,z){
 let edge=lake(x,z)
 for(const [a,b,w,d] of pools){
  if(abs(x-a)>w+42||abs(z-b)>d+42)continue
  const q=hypot((x-a)/w,(z-b)/d)
  edge=min(edge,(q-1)*min(w,d)+3*sin(x*.083+z*.024)+2.9*cos(z*.108+x*.041)+1.15*sin(z*.206-x*.157))
 }
 return edge
}
const mound=(x,z)=>exp(-x*x-z*z)
export function ground(x,z){
 const a=shore(x)-z,river=max(a,-a-375-56*sin(x*.0052))
 const d=min(river,poolEdge(x,z))
 const outside=smooth((hypot(x,z)-21)/42)
 // 平原上的低岗。背水一面坡脚放缓，城中高处彼此可望。
 const plain=2.25+.64*sin(x*.032)*cos(z*.027)+.53*cos(z*.039-x*.021)
   +10.5*mound((x-233)/97,(z+240)/116)+6.2*mound((x+25)/110,(z+312)/58)
   +7.9*mound((x-445)/118,(z+114)/54)+5.2*mound((x-138)/83,(z+32)/75)
 let base=floor+(plain-floor)*outside
 base+=13.6*mound((x-10)/38,(z-61)/27)*smooth((z-21)/27)
 // 临水的长院和原有的低阶，台地向西边的草甸落下去。
 const garden=smooth((13-abs(z+1))/6)*smooth((x+16)/4)*(1-smooth((x+9)/3))
 let y=-.5+(base+.5)*smooth((d+2.15)/(10+outside*9))
 y+=(floor-y)*garden
 const landing=(1-smooth((abs(z-2)-.52)/1.15))
 const stepBase=min(floor,max(-.42,floor+(x+12.7)*size.step[1]/size.step[0]-.09))
 y+=(stepBase-y)*landing*(1-smooth((x+12.7)/1.35))*smooth((x+19)/1.25)
 const ramp=(1-smooth((z-pier)/2))*(1-smooth((abs(x-4)-1.55)/2))*smooth((z-pier+24)/8)
 const deck=max(.39,.39+max(0,pier-3-z)*.12)
 y+=ramp*((z>pier-.43?-.71:deck)-y)
 return y
}
export const lane=z=>1.5+1.55*sin(z*.17)
export const cross=(x,j)=>j*9+.65*sin(.22*x+j)
export const stairTop=-12.7, stairN=43, stairEnd=stairTop-size.step[0]*stairN
// 从渡口到榆下只有一条路。旧渡、望城石和街坊均依它放样。
export function approach(z){
 const t=smooth((z-19)/11)
 const slope=5.5+5.6*cos((z-58)*.087)+1.1*sin((z-58)*.19)
 return lane(z)*(1-t)+t*(slope+(4-slope)*smooth((z-81)/24))
}
export const path=[]
for(let z=pier-.54;z>25;z-=.42)path.push([approach(z),z])
path.push([approach(25),25],[lane(19),19],[lane(15),15],[lane(10),10],[lane(6),6],
 [2.45,2.5],[1.65,0],[.79,-3],[lane(-6),-6],[lane(-9),-9],
 [-5,cross(-5,-1)],[-10,cross(-10,-1)],[-12.42,-9.1],[-12.97,-5.7],
 [-12.84,-2],[-12.46,2],[stairEnd+.15,2])
// The walk follows the actual paved surface. Interpolate over adjacent treads
// to keep the viewpoint steady while stepping down to the water.
export function tread(x,z){
 if(z>pier-1.41)return .431
 if(x<stairTop&&abs(z-2)<.51)return floor+(x-stairTop)*size.step[1]/size.step[0]
 if(x<-12.14&&abs(z-2)<.51)return floor
 return ground(x,z)+(z>23||x<-12?.016:.03)
}
const station=[0]
for(let i=1;i<path.length;i++){
 const [x,z]=path[i-1]
 station.push(station[i-1]+hypot(x-path[i][0],z-path[i][1]))
}
export const length=station.at(-1)
function point(s){
 let k=station.findIndex(v=>v>s)
 if(k<0)k=station.length-1
 k=max(1,k)
 const u=(s-station[k-1])/(station[k]-station[k-1])
 return path[k-1].map((v,j)=>v+u*(path[k][j]-v))
}
export function passage(s){
 const [x,z]=point(s),[u,w]=point(s+.84),[a,b]=point(s-.36)
 const y=tread(x,z)+eye
 const slope=(tread(u,w)-tread(a,b))*.82
 const section=z>pier-6?'旧渡':z>83?'江边平野':z>62?'上坡':z>54?'望城石':z>21?'下坡':x> -2?'榆下':z< -7?'横街':z>1.47&&x<stairTop?'临水石阶':'砚铺后廊'
 const look=smooth((7-abs(z-58))/5)
 return {from:[x,y,z],to:[x+u-a-.32*look,y+min(.39,max(-.43,slope))-.038-.12*look,z+w-b],section}
}
// 另一条猫眼路从葛铺穿堂。前后两进门的中缝一直对着倒数几级水阶。
export const shortWalk=14.52
function threshold(x){
 if(x<stairTop)return tread(x,2)
 const deck=smooth((-x-10.681)/.325)*smooth((x+12.147)/.312)
 return floor+.03+.098*deck
}
export function through(s){
 const x=-2.04-min(shortWalk,max(0,s)),z=1.97
 const y=threshold(x)+eye
 const rise=(threshold(x-.45)-threshold(x+.45))/.9
 const section=x> -4.65?'铺前':x> -7.36?'前店':x> -8.55?'晒院':x> -10.84?'三扇门':x>stairTop?'后廊':'临水石阶'
 return {from:[x,y,z],to:[x-1.6,y+rise*.84-.039,z],section}
}
export const crest=[ridge[0],ground(...ridge)+.53+eye,ridge[1]]
export const times=['晴昼','斜阳','月夜','晓雾'], seasons=['盛夏','初秋','深秋','暮春']
// 一个景使用同一组坐标。标记在目标附近，可独立于相机设定。
export const views=[
 ['迟城','未晞州 · 全城','从江上看，平野里有一道青。船靠岸了，才看清树梢间的黑瓦。',[446,488,602],[196,1,-149],43],
 ['长须江旧渡','江岸 · 石埠','第一班船还在岸边。靠船头的那个位置总是空着。',[6.78,1.46,pier+3.47],[4.28,.38,pier+1.13],42,[4,.6,pier]],
 ['绳磨过的石头','旧渡 · 拴船石','十几块石头排开。孔里磨得光亮，孔边还留着毛糙的一圈。',[3.28,.431+eye,pier-.93],[2.86,.601,pier+.16],53],
 ['坡顶望城','城南 · 望城石','夏天来过一回。秋深再来，树底下多出半条街。',crest,[6,-1.2,-34],30,crest],
 ['榆下','城南 · 树下市','檐下有几只猫等着，檐上也有。',[2.4,2.36,.13],[-.71,2.006,-2.13],43,[1.6,2,1]],
 ['碎太阳','榆下 · 老树根','一只睡着了，一只还在等叶子动。',[.64,floor+eye,1.26],[.24,1.61,.54],43,[-.15,2,.4]],
 ['留水砚','砚铺 · 西廊','蘸清水在石片上印一只爪。日头要晒过来了，快挪一挪影子。',[-12.04,floor+.128+eye,-1.506],[-11.69,1.747,-1.82],49,[-11.6,2,-2]],
 ['井边','长院 · 里进','前头的铺子还在讲价。院子走到头，一口井，一小片天。',[9.5,floor+eye,3.3],[10.15,1.92,1.4],58,[10,2,2]],
 ['晒葛布','布铺 · 晒院','风一来，布脚底下露出半截尾巴。',[11.25,floor+eye,-4.04],[10.1,1.82,-5.6],56,[10,2,-5]],
 ['几家后院','城南 · 临泽','从窄巷出来，几家后廊都朝着这一片草地。',[-12.8,2.51,-7.18],[-13.76,1.73,-1.93],64,[-14,2,-6]],
 ['石阶入水','浅泽 · 东岸','走到最后几级，水底下也有叶子。',[-13.4,tread(-13.4,2.11)+eye,2.11],[-17.8,.32,2],54,[-16.3,.48,2]],
 ['秋水','城南 · 浅泽','白鸟站在很浅的水里。更远处，天光一直铺到了岸边。',[-16.63,tread(-16.63,2.3)+eye,2.3],[-33,1.68,-2],47,[-42,.7,-2]],
 ['空亭','城南 · 草地','亭里只坐着一只白猫。风从平野上过来，先动了它的胡须。',[42.64,ground(42,0)+.25+eye,.09],[37,1.92,.16],63,[42,2,0]],
 ['黑瓦河','榆下 · 檐上','一排屋瓦接过一片天光。树梢的余雨落下，屋顶又亮了一回。',[-5,5.29,-15.22],[4,3.43,-12.61],53,[0,3.4,-12]],
 ['归鸟','浅泽 · 暮色','白鸟飞过平野，城里有几扇窗先亮了。',[-39,5.8,11],[1,5.85,-3],38,[-31,4,10],1],
 ['榆间灯火','后院 · 入夜','叶缝里一处一处亮起来。明晚再来数一数，这棵树上有几户人家。',[-17,1.85,3.12],[-9,2.43,.84],51,null,2],
 ['旧渡街坊','城南 · 榆下','从旧渡进来，过了老榆树往西拐。几家后院，合看一片水。',[55,59,113],[1,2,19],43,[1,2,0]],
 ['东街','城东 · 长街','长街上那么多块砖，它俩每天都来这一小片日头底下。',[385.5,ground(385.5,-137)+.058+eye,-137],[385.52,ground(385.5,-146)+1.16,-146],68,[387,4,-171]],
 ['北边的树','城北 · 平野','从北边走来，先望见一片树。走近了，才看见树下还有屋檐。',[112,45,-543],[196,0,-348],46,[159,4,-398]],
 ['千家灯火','城中 · 入夜','暮色从远处的平野过来。树底下，隔几家就亮起一扇窗。',[259,35,-159],[223,8,-193],49,[221,6,-191],2],
 ['看布','东街 · 长棚','整条街的布都牵到光底下。高处那只，已经看了一上午。',[384.37,ground(384,-136)+1.549,-136],[385.91,ground(385.5,-144)+1.28,-144],55,[385.5,9,-144]],
 ['穿堂','榆下 · 葛布铺','从街口朝里看，布脚底下有一道亮。',[-2.04,floor+.438,1.97],[-9.85,floor+.489,1.975],43,[-5,2,1.92]],
 ['三扇门','葛布铺 · 后廊','一扇门外有老根。一扇门前挂了深浅两块布。',[-13.57,2.054,2.33],[-10.84,1.995,1.96],64,[-11,2,1.93]],
 ['廊上看水','葛布铺 · 西窗','昨夜来时，廊下只有水声。今早有几只白鸟。',[-10.38,floor+.435,1.942],[-16,1.559,1.943],52,[-10,2,2],3],
 ['接春席','榆下 · 草地','还差这么一小块。小黄猫把自己午睡的席子叼来了。',[-13.39,floor+.573,7.06],[-14.24,floor+.113,8.265],53,[-14,2,8.1],1,3],
 ['树上的雨','后廊 · 榆荫','日头出来了。水边那棵树，又下了一阵雨。',[-12.332,2.115,-5.685],[-14.82,1.836,-1.92],58,[-15,2,-2],0,0],
 ['水边早起','浅泽 · 拂晓','最远的那只白鸟，先有了影子。',[-16.85,.534,1.96],[-25.32,.626,.9],38,[-20,.6,1],3],
 ['檐上长街','东街 · 廊上','隔着一条街，两边檐下的猫能看见彼此。',[384.72,ground(385.5,-152.88)+1.96,-152.61],[385.54,ground(385.5,-140)+1.04,-140],61,[384.72,8.9,-152.61],1]
]
