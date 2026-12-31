// 院子的位置由分街时留下的地块决定。镜头和院里的猫都从同一块地起算。
import {views as street,cos,sin,eye} from './atlas.js'
import {layout} from './districts.js'
export const coreCount=64
export const lots=layout(coreCount)
export function at(p,x,y,z){
 return [p.x+x*cos(p.angle)+z*sin(p.angle),p.y+.31+y,p.z+z*cos(p.angle)-x*sin(p.angle)]
}
const yards=[
 ['留一盏','城中 · 灯棚','街口的灯都收了。还剩这一盏，底下有两个没回家的。',[.68,eye,3.41],[-.25,.49,1.77],57,2],
 ['布脚下','城北 · 晒场','短了一截的那匹，底下多出一条小巷。',[.46,eye,4.86],[-.05,.36,2.16],49,0],
 ['砚里天','城东 · 石院','石上盛着昨夜的雨。一只猫低头，水里也有一只。',[.147,.494,1.722],[-.481,.229,.839],51,3],
 ['展开半张','城西 · 席院','那一头还卷着。这一头已经睡上了。',[.776,.372,2.257],[.034,.168,1.355],48,1],
 ['上树的路','北街 · 木作','东墙拆下来的几块旧木板，一直搭到老榆树的横枝上。',[3.47,1.13,6.07],[5.68,1.21,3.48],55,0],
 ['碗里碗外','城南 · 陶院','这一只碗烧得大了。今天早上，自己长出两个耳朵。',[.491,.382,2.122],[-.022,.163,1.246],47,0],
 ['空着的那块','东街 · 树下','日头挪了一块石头的地方。它也跟着挪了一块。',[-4.42,.42,5.57],[-5.51,.23,4.32],50,1]
]
export const views=[...street,...yards.map(([title,area,desc,from,to,fov,t],i)=>{
 const p=lots.yards[i],target=at(p,...to)
 return [title,area,desc,at(p,...from),target,fov,at(p,0,4,1),t]
})]
const late=lots.yards[6]
views.push(['扫瓦','东街 · 矮檐','一片叶子在瓦上走了好久。两只小猫，一只猜左边，一只猜右边。',
 at(late,4.78,.362,3.841),at(late,4.423,.431,2.032),48,at(late,4.4,1.3,1.21),1,2])
