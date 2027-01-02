import {body} from '../共同营造/世界.js'
const board=body.gangway,boat=body.family
const deck=.84*boat.depth-boat.draft,top=.565,drop=top-deck,run=Math.sqrt(board.length**2-drop**2)
const x=-40,start=-17.72,end=start-run,z=end-.71
export const berth={x,z,deck,start,end}
export function onBoard(X,Z){
 if(Math.abs(X-x)<board.width*.5-.08&&Z<start&&Z>=end)return top-drop*(start-Z)/run
 if(Math.abs(X-x)<boat.width*.31&&Z<end&&Z>=z-.055)return deck+.012
}
export function gangway(w){
 const angle=-Math.asin(drop/board.length),y=(top+deck)/2
 w.box(x,y-board.thickness/2,(start+end)/2,board.width,board.thickness,board.length,0xad7745,0,angle)
 for(let s=board.tread;s<board.length;s+=board.tread){
  const t=s/board.length
  w.box(x,top-drop*t+.004,start-t*run,board.width-.03,.013,.021,0x714832,0,angle)
 }
 for(const d of [-1,1]){
  w.beam([x+d*.79,.619,-17.74],[x+d*.23,boat.depth-boat.draft,z+.64],.018,0x926836)
 }
}

// 只在埠头这一小段无遮挡栈板上，低处面对面停留，才算一次照面。
// 一趟游历里先张望，下次再来会慢眨眼。站着不走不累计，暂停不结算。
export function quayMemory(){
 let seen=0,arrived=null,met=false,looked=-Infinity,last=-Infinity
 return (p,t,hour,walking)=>{
  const gap=t-last
  last=t
  const passed=walking&&hour!==3&&p.y<1.08&&p.y>.7&&
   p.x>=-40.6&&p.x<=-39.43&&p.z>-17.04&&p.z<-15.69
  if(!passed){
   arrived=null
   if(Math.hypot(p.x+40.35,p.z+17.07)>3)met=false
  }else if(!met){
   if(arrived===null||gap>1.25)arrived=t
   if(t-arrived>=.9){arrived=null;met=true;seen++;looked=t}
  }
  const u=t-looked
  const glance=passed?Math.min(1,u*3,Math.max(0,(3.5-u)*.7)):0
  const blink=seen>1&&passed?Math.max(0,Math.min(1,(u-.42)*2.4,(1.75-u)*2.4)):0
  return {seen,glance,blink}
 }
}
