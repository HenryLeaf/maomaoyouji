// 两江城北屋和树院选用的具体构件，构建时须通过外部原文校核。
import {standardCat,pierHeight} from './vessels.js'
const H=standardCat.shoulder
export const fittings={
  doorW:.54*H,doorH:1.25*H,rise:.14*H,run:.41*H,
  cupW:.4*H,cupH:.15*H,foot:.22*H,trayW:.8*H,trayD:.55*H,trayH:.08*H,
  ear:.08*H,table:.5*H
}

export const courtyard={drop:4.11-3.16,span:5.06}
courtyard.steps=Math.round(courtyard.drop/fittings.rise)

// 平水短埠，两岸共用。正中踏步，靠外的缓坡直通最下面的候船板。
export const quayWalk={top:3,base:pierHeight,span:11.6,steps:75,upper:4.5,lower:12.8}
quayWalk.rise=(quayWalk.top-quayWalk.base)/quayWalk.steps
quayWalk.run=(quayWalk.span-quayWalk.upper)/quayWalk.steps
export function tread(d){
  const q=quayWalk
  return q.top-q.rise*Math.min(q.steps,Math.max(0,Math.floor((d-q.upper)/q.run)+1))
}
export function incline(d){
  const q=quayWalk
  return q.top-(q.top-q.base)*Math.min(1,Math.max(0,d/q.span))
}
