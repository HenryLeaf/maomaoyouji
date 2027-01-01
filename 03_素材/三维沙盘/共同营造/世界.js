// Native authoring coordinates stay local. Exchange camera positions and dimensions in metres.
import source from './原件.mjs'
export const body=source
export const metrics={
 两江城:1,迟城:1,山下镇:1,
 衔蝉城:body.shoulder/(.37+.179),
 猫冬城:3.6/6.84 // 旧城测绘基线，不能随某型船改尺
}
export function metres(town,values){
 if(!Object.hasOwn(metrics,town)||!values.every(Number.isFinite))throw Error('无效的沙盘坐标')
 return values.map(x=>x*metrics[town])
}
export function catFrame(town,width,back,shoulder){
 return [body.head/width,body.shoulder/shoulder,body.length/back].map(x=>x/metrics[town])
}
