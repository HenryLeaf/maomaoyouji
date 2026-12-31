// 米制平面。东为 x 正向，北为 z 负向，浅泽与江面标高同为 0。
// H 按《南国底层器物设定》M00 试换算，眼位沿用山下镇的近景。
export const H=.26, eye=.32, floor=1.48
export const size={
  door:[1.55*H,2.12*H],window:[1.1*H,.98*H],sill:.5*H,
  board:[1.6*H,.5*H,.8*H],step:[.4*H,.135*H],cup:.4*H,
  ferry:[3.6,1.15,.45,.18], skiff:[2,.62,.28,.08],kitten:.7
}
export const {PI,sin,cos,abs,hypot,min,max,exp,sqrt}=Math
export const smooth=t=>(t=min(1,max(0,t)),t*t*(3-2*t))
export function shore(x){
 const near=34+.086*x+1.65*sin((x-4)*.102)+.63*sin(x*.23)
 const far=73+23*sin((x-75)*.008)+8*sin(x*.031)+1.7*cos(x*.07)
 return near+(far-near)*smooth((abs(x)-38)/118)
}
export const pier=shore(4)
export function lake(x,z){
  const r=hypot((x+48)/29,(z+3)/24)
  return (r-1)*25+(.78*sin(z*.59+x*.16)+.32*sin(z*1.3)+1.05*sin(x*.53))*smooth(abs(z-2)/7)
}
// 平野上的几处浅水，南边一处接原有石阶。水岸形状与城界分别计算。
export const pools=[[-179,-34,97,72],[-280,-215,72,117],[0,-501,137,63],[480,-505,74,47],[696,-213,64,120]]
export function poolEdge(x,z){
 let edge=lake(x,z)
 for(const [a,b,w,d] of pools){
  if(abs(x-a)>w+24||abs(z-b)>d+24)continue
  edge=min(edge,(hypot((x-a)/w,(z-b)/d)-1)*min(w,d)+6.5*sin(x*.073+z*.019)+4.1*cos(z*.108+x*.043)+3.2*sin(z*.035-x*.1))
 }
 return edge
}
export function ground(x,z){
  const a=shore(x)-z,river=max(a,-a-350-39*sin(x*.0052))
  const d=min(river,poolEdge(x,z))
  const countryside=smooth(max(abs(x)-23,abs(z)-20)/24)
  let base=floor+countryside*(.5*sin(x*.17)*cos(z*.13)+.28*sin(x*.44+z*.22)+.83*sin(z*.07-x*.057))
  base+=4.1*exp(-((x-38)**2+(z-22)**2)*.006)*smooth((x-21)/13)
  const outside=smooth((hypot(x,z)-32)/32)
  const plain=2.45+1.15*sin(.014*x+.005*z)*cos(z*.017)+.65*cos(x*.023-z*.008)
  base+=(plain-base)*outside
  let y=-.48+(base+.48)*smooth((d+2.2)/10)
  const landing=(1-smooth((abs(z-2)-.52)/1.15))
  const yard=(1-smooth((abs(z+1)-5)/2))*smooth((x+16)/3)
  y+=(floor-y)*yard*(1-smooth((x+9)/2))
  const stepBase=min(floor,max(-.42,floor+(x+12.7)*.3375-.09))
  y+=(stepBase-y)*landing*(1-smooth((x+12.7)/1.35))*smooth((x+19)/1.25)
  // 石埠和临水小阶的基础另建。岸外保持水深。
  const ramp=(1-smooth((z-pier)/2))*(1-smooth((abs(x-4)-1.55)/1.45))*smooth((z-24)/1.2)
  const path=max(.39,floor-max(0,z-25)*.146)
  y+=ramp*((path-(z>pier-.43?1.1:0))-y)
  return y
}
export const lane=z=>1.5+1.55*sin(z*.17)
export const cross=(x,j)=>j*9+.65*sin(.22*x+j)
export const stairTop=-12.7, stairN=43, stairEnd=stairTop-size.step[0]*stairN
export const path=[
 [4,pier-.5],[4,25],[lane(19),19],[lane(15),15],[lane(10),10],[lane(6),6],
 [2.45,2.5],[1.65,0],[.79,-3],[lane(-6),-6],[lane(-9),-9],
 [-5,cross(-5,-1)],[-10,cross(-10,-1)],[-12.42,-9.1],[-12.97,-5.7],
 [-12.84,-2],[-12.46,2],[stairEnd+.15,2]
]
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
 const slope=(tread(u,w)-tread(a,b))*.8
 const section=s<station[1]?'旧渡':s<station[4]?'上坡':s<station[10]?'榆下':s<station[13]?'横街':s<station[16]?'砚铺后廊':'临水石阶'
 return {from:[x,y,z],to:[x+u-a,y+min(.17,max(-.338,slope))-.038,z+w-b],section}
}
export const times=['晴昼','斜阳','月夜'], seasons=['盛夏','初秋','深秋']
// 一个景使用同一组坐标。标记在目标附近，可独立于相机设定。
export const views=[
 ['迟城','未晞州 · 全城','从旧渡往北，走过榆下。回头一看，才走了城南的一个街坊。',[415,533,523],[211,1,-186],44],
 ['长须江旧渡','江岸 · 石埠','第一班船还在岸边。靠船头的那个位置总是空着。',[10,3.1,39],[3,.57,33],47,[4,.6,34]],
 ['绳磨过的石头','旧渡 · 拴船石','十几块石头排开。孔里磨得光亮，孔边还留着毛糙的一圈。',[3.28,.431+eye,33.61],[2.86,.61,34.2],53],
 ['坡顶望城','渡东 · 缓坡','从这块石头上望过去，夏天看树梢，秋深了再数屋脊。',[37,ground(37,21)+.53+eye,21],[-4,2.6,0],43,[37,6,21]],
 ['榆下','城南 · 树下市','几条街在树下碰头。卖葛布的把布角牵到日头底下看。',[3,3.85,6.1],[.66,2.04,-.5],51,[1.6,2,1]],
 ['碎太阳','榆下 · 老树根','一只睡着了，一只还在等叶子动。',[.64,floor+eye,1.26],[.24,1.61,.54],43,[-.15,2,.4]],
 ['留水砚','砚铺 · 西廊','蘸清水在石片上印一只爪。日头要晒过来了，快挪一挪影子。',[-12.04,floor+.128+eye,-1.506],[-11.69,1.747,-1.82],49,[-11.6,2,-2]],
 ['井边','长院 · 里进','前头的铺子还在讲价。院子走到头，一口井，一小片天。',[9.5,floor+eye,3.3],[10.15,1.92,1.4],58,[10,2,2]],
 ['晒葛布','布铺 · 晒院','风一来，布脚底下露出半截尾巴。',[11.25,floor+eye,-4.04],[10.1,1.82,-5.6],56,[10,2,-5]],
 ['几家后院','城南 · 临泽','从窄巷出来，几家后廊都朝着这一片草地。',[-17,4.45,-8.8],[-10,1.62,1.6],48,[-14,2,-6]],
 ['石阶入水','浅泽 · 东岸','走到最后几级，水底下也有叶子。',[-13.4,tread(-13.4,2.11)+eye,2.11],[-17.8,.32,2],54,[-16.3,.48,2]],
 ['秋水','城南 · 浅泽','白鸟站在很浅的水里。更远处，天光一直铺到了岸边。',[-16.63,tread(-16.63,2.3)+eye,2.3],[-33,1.68,-2],47,[-42,.7,-2]],
 ['空亭','城南 · 草地','亭里只坐着一只白猫。风从平野上过来，先动了它的胡须。',[42.64,ground(42,0)+.25+eye,.09],[37,1.92,.16],63,[42,2,0]],
 ['黑瓦河','榆下 · 檐上','一排屋瓦接过一片天光。树梢的余雨落下，屋顶又亮了一回。',[-5,5.29,-15.22],[4,3.43,-12.61],53,[0,3.4,-12]],
 ['归鸟','浅泽 · 暮色','白鸟飞过平野，城里有几扇窗先亮了。',[-39,5.8,11],[1,5.85,-3],38,[-31,4,10],1],
 ['榆间灯火','后院 · 入夜','叶缝里一处一处亮起来。明晚再来数一数，这棵树上有几户人家。',[-17,1.85,3.12],[-9,2.43,.84],51,null,2],
 ['旧渡街坊','城南 · 榆下','从旧渡进来，过了老榆树往西拐。几家后院，合看一片水。',[33,32,65],[0,1.5,4.8],44,[1,2,0]],
 ['东街','城东 · 长街','长街上那么多块砖，它俩每天都来这一小片日头底下。',[385.5,ground(385.5,-137)+.058+eye,-137],[385.82,ground(385.82,-148)+1.41,-148],68,[387,4,-171]],
 ['北边的树','城北 · 平野','从北边走来，先望见一片树。走近了，才看见树下还有屋檐。',[112,45,-543],[196,0,-348],46,[159,4,-398]],
 ['千家灯火','城中 · 入夜','暮色从远处的平野过来。树底下，隔几家就亮起一扇窗。',[259,35,-159],[223,8,-193],49,[221,6,-191],2]
]
