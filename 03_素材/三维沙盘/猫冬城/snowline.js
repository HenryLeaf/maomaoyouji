// Coordinates in the same valley as the western wards. Keep the river bed intact.
const {sin,cos,abs,max,min}=Math
export const X=-965,Z=-534,Y=16
export const cabins=[[0,-6],[-12,-7],[12,-6],[24,-8],[-7,7],[6,8],[19,7],[4,-18],[17,-19]]
const ease=t=>{t=min(1,max(0,t));return t*t*(3-2*t)}
const path=u=>3.3*sin((u+54)*.117)*(1-ease((u+53)/20))
export function clearing(x,z){
 const u=x-X,v=z-Z
 return u>=-134&&u<=86&&v>=-62&&v<=42
}
export function snowline(x,z,h,shore){
 if(!clearing(x,z))return h
 const u=x-X,v=z-Z,d=abs(v-path(u))
 const margin=min(u+134,86-u,v+62,42-v,shore(x,z)-3)
 const pass=ease((-u-27)/40)
 const plain=Y+pass*10+.65*sin(.21*v)*ease((d-25)/17)
 const ridge=ease((-u-20)/12)*(16+.22*d)*ease((d-3.6)/14)*Math.exp(-(((u+66+v*.37)/19)**2))*(1+.14*sin(v*.31+u*.51)+.1*cos(v*.93-u*.59))
 return h+(plain+ridge-h)*ease(margin/15)
}
export function passView(t,ground){
 const u=-111+t*91
 const p=a=>[X+a,ground(X+a,Z+path(a)),Z+path(a)]
 const eye=p(u),aim=p(u+9)
 eye[1]+=.63;aim[1]+=1.55
 return [eye,aim]
}
export const weatherAt=i=>({64:'snow',65:'wind',66:'rime',69:'snow'})[i]||'clear'
export function winterViews(ground){
 const at=(u,h,v)=>[X+u,Y+h,Z+v]
 return [
  ['山口那边','西山 · 入谷','再往前几步，能看见第一缕炊烟。',...passView(0,ground),68,'松树脚下是一坡黄草。',0,0],
  ['雪堆上头','山口下 · 屋脊','从这里数，村里一共有几根烟囱？',at(-21,3.65,5.4),at(0,2,-2),61,'隔壁的院门露出来了。',1,0],
  ['半扇门','村巷 · 背风处','门前的雪又高了一截。',at(.94,.81,1),at(-.98,.93,-2.8),74,'檐下还留着一捆柴。',0,0],
  ['一夜白枝','山脚 · 林边','细到枝梢的那一截也是白的。',at(34,.66,9),at(41,4.1,2),63,'枝梢上长出细小的叶子。',0,0],
  ['冰底下','湖心岛以北','一片叶子，旁边还有一串小泡。',[157,.71,-940.13],[156.92,.04,-941.06],60,'水面上映着天光。',0,0],
  ['收冰','远岸 · 朝湖心岛','两道雪橇印一直往岸上去。',[158.2,1.98,-951.6],[156.15,.54,-945.22],64,'隔着水，岛上的树都绿了。',0,0],
  ['炉边看雪','山口下 · 南窗','刚才还能看见对面那扇门。',at(.17,.88,-7.31),at(-.84,1.02,-4.12),71,'窗外的廊板上有一块太阳。',3,0],
  ['月下雪原','离村的松林','树梢上的雪，落了一阵。',at(55,.68,6),at(54,2.93,-9),64,'月光落在草坡上。',2,0]
 ]
}
