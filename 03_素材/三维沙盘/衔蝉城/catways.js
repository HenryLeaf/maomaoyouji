// East, north, and the height of the upper face beneath the paws.
// A solid landing is built at every stop. The entrance and exit use
// the existing streets, so that a stroll can continue at either end.
export function ways(treeFloor){
 return [
  [[-6.45,20.49,4,'鱼市'],[-6.94,22.42,4.61,'木箱'],[-7.42,23.59,5.32,'矮墙'],
   [-8.81,24.05,6.06,'窗沿'],[-10.28,24.05,6.74,'瓦背'],[-11.85,24.05,7.08,'屋脊'],
   [-13.49,24.05,7.78,'旧檐'],[-15.17,24.06,8.47,'横枝'],[-16.44,24.95,9.16,'晒台'],
   [-16.44,26.48,9.97,'上门'],[-16.44,29.50,10,'墙头'],[-16.44,32.52,10,'上街']],
  [[242.63,155.88,18.54,'石巷'],[243.88,156.17,19.63,'墙头'],[245.02,156.17,20.81,'横木'],
   [246.07,156.17,21.85,'瓦檐'],[247.32,156.17,22.68,'门楣'],[248.85,156.17,22.79,'邻家'],
   [250.14,155.87,23.57,'窗台'],[251.23,155.87,24.58,'雨搭'],[251.72,154.97,25.65,'木台'],
   [252.2,154.05,26.77,'栏头'],[253.25,154.55,26.64,'上巷']],
  [[60,583.95,treeFloor,'树荫'],[59.13,584.84,treeFloor+.55,'老根'],
   [59.53,586.15,treeFloor+1.28,'树杈'],[58.59,587.02,treeFloor+2.1,'横枝'],
   [58.63,588.28,treeFloor+2.94,'枝头'],[56.91,588.23,treeFloor+3.19,'树上的窝']]
 ]
}

export function nearestStep(paths,x,north,h){
 let best=Infinity,result
 for(const path of paths)for(const [index,[u,v,z]] of path.entries()){
  const end=index===0||index===path.length-1
  const dh=Math.abs(h-z),dist=Math.hypot(x-u,north-v)
  if(dh>(end?.65:.38)||dist>(end?1.35:.84))continue
  const score=dist+dh*1.6
  if(score<best){best=score;result={path,index}}
 }
 return result
}

// The two slopes of a jump meet at zero vertical speed. Raising the apex
// changes both the time in the air and where the apex falls in plan.
export function jumpArc(from,to){
 const peak=Math.max(from[2],to[2])+.37
 const up=Math.sqrt((peak-from[2])*2/9.81)
 const duration=up+Math.sqrt((peak-to[2])*2/9.81)
 return {duration,at(seconds){
  const t=Math.min(1,Math.max(0,seconds/duration))
  return [from[0]+(to[0]-from[0])*t,from[1]+(to[1]-from[1])*t,peak-4.905*(t*duration-up)**2]
 }}
}

const {cos,sin}=Math
const wood=0x704126,beamRed=0x934635,slate=0x435968,silver=0x94aaa5
export function buildLedges({box,beam,ball,put,post,ring,lamp,bough},path,kind){
 const tip=kind===2?path.length:path.length-1
 for(let i=1;i<tip;i++){
  const [x,y,h]=path[i], [u,v,z]=path[i-1]
  const stone=i===1&&kind===1||kind===0&&(i===2||i===10)
  if(kind===2||kind===0&&i===7){
   // Broad climbing limb with a low fork worn smooth along its upper side.
   const root=kind===2?[61.88,587.17,h-.42-i*.24]:[-15.38,25.26,h-1.27]
   const fork=[(x+root[0])*.5,(y+root[1])*.5+.31,h-.38]
   bough(root,fork,.405,0x64432b)
   bough(fork,[x-.31,y,h-.139],.267,0x785034)
   box(x,y,h-.078,.86,.156,.57,0x785339,.18)
   for(const a of [-1,1])ball(x+.33*a,y+.07*a,h-.145,.28,.14,.38,0x775235)
   const sprig=[x+.79,y+.71,h+.213]
   bough(fork,sprig,.087,0x714c2f)
   for(let k=0;k<11;k++){
    const t=k*2.4
    put('leaf',sprig[0]+.26*cos(t),sprig[1]+.19*sin(t),sprig[2]+k*.027,.155,.056,.08,[0x70843d,0x94a451,0xb8be56][k%3],t,.41)
   }
   if(i===path.length-1){
    // Shallow at the edge so both cats at the roots stay in view.
    for(let k=0;k<8;k++)ring(x,y,h-.13+k*.024,.646-.083*cos(.23*k),k%3?0xaf8050:0xd9aa6b)
    box(x,y,h-.06,1.2,.12,1.1,wood)
   }
  }else if(stone){
   const floor=kind===1?18.08:4
   box(x,y,(h+floor)/2,1.02,h-floor-.06,.78,0x8a8777)
   if(kind===1){
    for(let k=0;k<4;k++){
     const z=h-.26-.226*k
     const seam=k%2?.14:-.19
     for(const side of [-1,1]){
      const end=side*.39
      box(x-.51,y+(end+seam)/2,z,.068,.207,Math.abs(end-seam)-.01,k%2?0x786e62:0x896c59)
     }
    }
    for(let k=0;k<23;k++){
     const t=k*2.4
     put('leaf',x+.38*cos(t),y-.38+.159*sin(t),h-.14+.069*cos(t*4),.085,.102,.039,k%2?0x497342:0x879c48,t)
    }
   }
   box(x,y,h-.073,1.12,.146,.88,0xc6b492)
  }else{
   const width=kind===0?1.35:1.01
   const tile=kind===0&&[4,5,6].includes(i)||kind===1&&(i===3||i===7)
   const floor=kind===0?4:18
   if(kind===0&&i===1){
    box(x,y,4.3,1.09,.6,.83,0x9a6740)
    for(let j=0;j<4;j++)box(x,y-.426,4.09+.145*j,1.13,.106,.04,0xc99461)
   }else{
    for(const sign of [-1,1]){
     const a=x+sign*width*.39
     if(kind===0&&i>=3&&i<=6){
      beam([a,25.51,h-1.39],[a,y-.28,h-.21],.102,wood)
      box(a,24.79,h-.24,.103,.102,2.26,beamRed)
     }else if(kind===0||i===2||i>=7)post(a,y+.21,floor,.061,h-floor-.14,wood)
     else beam([a,y-.58,h-.87],[a,y+.26,h-.17],.093,beamRed)
    }
   }
   box(x,y,h-.133,width,.146,.95,wood)
   for(let j=0;j<7;j++){
    const w=width/7
    box(x+(j-3)*w,y,h-.036,w-.004,.072,.98,tile?(j===2?silver:slate):j%2?0xb67c49:0xa96a43)
   }
   if(tile){
    // Rounded tile courses, fascia and the small end caps under the lip.
    for(let k=-3;k<=3;k++){
     const a=x+k*width/7
     beam([a,y-.56,h-.029],[a,y+.49,h-.029],.058,slate)
     ball(a,y-.568,h-.069,.062,.063,.026,k===0?0xb7a47a:0x688184)
     ball(a,y-.586,h-.072,.032,.031,.013,0x354554)
    }
    for(let s of [-1,1])box(x,y+.5*s,h-.23,width,.13,.096,slate)
   }
  }
  // Low-contrast dusty toe prints. Leave the grass and stone unmarked.
  if(i%3===1){
   const side=kind===0?-1:1
   for(const s of [-1,1]){
    const a=x+s*.145,b=y+s*.071
    ball(a,b,h+.004,.038,.006,.05,0xe0bf8b)
    for(let j=-1;j<=1;j++)ball(a+side*(.068-.01*j*j),b+j*.037,h+.004,.017,.006,.014,0xe0bf8b)
   }
  }
 }
 if(kind===0){
  // The short tiled cover reaches back to the front wall.
  for(let i=3;i<=6;i++){
   const [x,y,h]=path[i]
   box(x,y+1.12,h-.14,1.41,.16,1.36,i===3?wood:slate)
   for(let j=-3;j<=3;j++)box(x+.19*j,y+1.123,h-.053,.172,.081,1.4,i===3?0xa56640:0x566b6d)
   if(i===3||i===6)lamp(x+.46,y+.63,h-.52,.158)
  }
  box(-16.44,28.46,9.844,1.36,.31,3.14,wood)
  box(-16.44,26.95,9.86,1.36,.18,1.62,wood)
  for(const s of [-1,1])beam([-16.44+s*.53,29.97,8.39],[-16.44+s*.53,27,9.78],.15,wood)
  lamp(-17.32,27.6,9.18,.18)
 }else if(kind===1){
  // Shared lamp and two house fronts on either side of the narrow stair.
  beam([248.46,155.24,26.88],[248.46,158.91,26.52],.055,wood)
  lamp(248.46,157.8,26.37,.17)
  for(let i=0;i<6;i++){
   const x=245.9+i*.747,h=21.36+i*.38
   box(x,155.87,h-.44,.064,.725,.089,beamRed)
   box(x,155.75,h-.67,.075,.016,.41,0xdfb267)
   lamp(x,155.7,h-.83,.105)
  }
  for(let i=0;i<5;i++){
   const u=247.19+i*.41
   box(u,158.33,24.46,.39,1.06+.09*cos(i*3),.078,i%2?0x357568:0x286254)
   box(u,158.28,24.091,.34,.046,.026,0xdfb267)
  }
  for(let i=0;i<5;i++)put('leaf',246+i*.36,155.54,21.22+i*.27,.26,.24,.25,0x678345,i)
 }
}
