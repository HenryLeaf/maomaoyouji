// 一个入口可按物件、用途和地貌检索。标签只筛选候选，不改变世界设定。
import {readFileSync,existsSync,readdirSync} from 'node:fs'
import {resolve,basename,dirname} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
const root=dirname(fileURLToPath(import.meta.url))
const legacy=['枕窗城','两江城','猫冬城','山下镇','衔蝉城','长夏州','迟城']
export const profiles={枕窗城:'河谷 山地',两江城:'水湾 江洲',猫冬城:'坡岸 寒地',山下镇:'河谷 山地',衔蝉城:'坡岸 山地',长夏州:'水湾 暑地',迟城:'河谷 榆荫',芦苇镇:'江洲'}
const rows=[
 // 文件、入口、来源、适用环境、关键词。第五列供搜索。
 ['世界.js','body','共用','通用','身体 船 门 尺度'],
 ['坡基.js','footings','共用','通用','地基 台阶'],
 ['视向.mjs','orbitView','共用','通用','视角 鼠标'],
 ['行路.js','createFlight','共用','通用','猫眼 行走'],
 ['兼容.js','rendererFor','共用','通用','轻量'],
 ['光栅.js','softwareRenderer','共用','通用','软绘'],
 ['旅途.js','travel','共用','通用','风声 导航 存档'],
 ['街坊.js','street','共用','通用','屋舍 乔木 树 屋顶'],
 ['河岸.js','river','共用','通用','桥 地形 水路 选址 通行'],
 ['猫.js','residents','共用','通用','猫 衣服 披肩 帽子 斗笠 三花'],
 ['猫颜','rigidHead','共用','通用','猫 眼睑 神态 头骨'],
 ['近响.js','closeSounds','共用','通用','声音'],
 ['借步.js','windowRun','共用','通用','动作 窗台'],
 ['沿路安家.js','neighbourhood','共用','通用','聚落'],
 ['寒雾','mistGLSL','猫冬城','寒地 山地','雾'],
 ['风雪','snowfall','猫冬城','寒地','天气 雪 风'],
 ['冰面','iceField','猫冬城','寒地','河冰 冬'],
 ['雪夜与月色','winterSky','猫冬城','寒地 江洲 水湾','天气 月光 余晖'],
 ['绒毛与头脸','makeFinishes','猫冬城','通用','皮毛 猫'],
 ['坡地采高','meshHeight','猫冬城','坡岸 山地 江洲','台基'],
 ['水面镜像','makeRiver','猫冬城','水湾 江洲 河谷','水 反射'],
 ['夏云与天光','makeWeather','长夏州','暑地 水湾 河谷 山地','天气 夏 云'],
 ['木作','makeCraft','长夏州','通用','建筑 木料'],
 ['山城居民','makeResidents','衔蝉城','山地 坡岸','猫 衣服 行走'],
 ['山城声场','foley','衔蝉城','山地 坡岸','声音'],
 ['山轨','makeIncline','衔蝉城','衔蝉城','轨道 绞盘'],
 ['山城天幕','mountainSky','衔蝉城','山地 坡岸','天气 云'],
 ['rain','rain','衔蝉城','通用','天气 雨 檐水'],
 ['storm','fragment','衔蝉城','通用','天气 暴雨 湿石'],
 ['eaves','roof','衔蝉城','通用','重檐 屋顶'],
 ['旧化','makeWeathering','迟城','通用','材质'],
 ['榆树与落叶','makeLand','迟城','榆荫 河谷','乔木'],
 ['四季水光','makeAtmosphere','迟城','河谷 水湾','天气 月色 倒影'],
 ['山窗晴雨','windowWeather','枕窗城','河谷 山地','天气 春雾 雨影 月色 冬阳 天候'],
 ['山谷天光','makeLight','山下镇','山地 河谷','天气 雨'],
 ['江月与灯火','makeAtmosphere','两江城','水湾 江洲','天气 月色 灯笼'],
 ['舟尺','vessels','两江城','水湾 江洲 河谷','船 渡船 跳板'],
 ['船壳','hullData','两江城','水湾 江洲 河谷','船 舟'],
 ['门窗','facade','共用','通用','门 木格门 窗户'],
 ['铺面','shop','江洲试建','通用','背篓 桌子 矮案 碗 盏 灯具 招牌 门牌 芦席 芦帘'],
 ['芦荡','reeds','江洲试建','江洲 水湾','芦苇 秋分 霜'],
 ['依院成村','grow','共用','通用','聚落 院落 选址 门路 分期 窗景 择址'],
 ['洲岸','island','江洲试建','江洲','洲 渡口 码头'],
 ['岸声','shoreSound','江洲试建','水湾 江洲 河谷','声音 水声 听点'],
 ['秋水','autumn','江洲试建','江洲 水湾','天气 晨霜 月色 斜阳 雨']
]
export const assets=rows.map(([key,entry,source,land,tags])=>({
 id:key.split('.')[0],file:key.includes('.')?key:'资产库/'+key+'.mjs',entry,source,land,tags,version:1,only:key==='山轨'?'衔蝉城':null
}))
export function validate(list=assets){
 const ids=new Set(),files=new Set()
 for(const a of list){
  if(ids.has(a.id)||files.has(a.file)||!a.source||!a.land||!a.tags||!Number.isInteger(a.version)||a.version<1)throw Error('重复或不完整的资产 '+a.id)
  ids.add(a.id);files.add(a.file)
  if(!new RegExp('export (?:function|const|class) '+a.entry+'\\b').test(readFileSync(resolve(root,a.file),'utf8')))throw Error('资产入口缺失 '+a.file)
 }
 for(const f of readdirSync(root+'/资产库'))if(!files.has('资产库/'+f))throw Error('资产未登记 '+f)
}
export function recommend(town,land=profiles[town]){
 validate()
 if(!land||land.split(' ').some(k=>!['通用','河谷','坡岸','水湾','江洲','寒地','山地','暑地','榆荫'].includes(k)))throw Error('请提供地貌')
 const selected=assets.filter(a=>a.only?a.only===town:a.land.split(' ').some(k=>k==='通用'||land.split(' ').includes(k)))
 return {town,land,versions:Object.fromEntries(selected.map(a=>[a.id,a.version]))}
}
export function verify(dir,inputs=[]){
 const town=basename(dir)
 validate()
 for(const f of inputs){
  const path=resolve(dir,f)
  const restricted=assets.find(a=>a.only&&a.only!==town&&resolve(root,a.file)===path)
  if(restricted)throw Error(restricted.id+'仅限'+restricted.only)
 }
 if(legacy.includes(town))return
 const read=f=>JSON.parse(readFileSync(resolve(dir,f)))
 const plan=read('资产清单.json'),land=existsSync(resolve(dir,'地方.json'))?read('地方.json').kind:plan.land
 const expected=recommend(town,land)
 if(plan.town!==town||plan.land!==land||Object.entries(expected.versions).some(([id,v])=>plan.versions[id]!==v))throw Error('先按地貌重新获取资产 '+town)
 for(const [id,v] of Object.entries(plan.versions))if(!assets.some(a=>a.id===id&&a.version===v&&(!a.only||a.only===town)))throw Error('资产版本待核 '+id)
 for(const f of inputs){
  if(f.includes('node_modules/'))continue
  const path=resolve(dir,f),asset=assets.find(a=>resolve(root,a.file)===path)
  if(asset&&!plan.versions[asset.id])throw Error('未选用 '+asset.id)
  if(!asset&&!path.startsWith(root+'/')&&!['city.js','flight.js','地方.json'].some(k=>resolve(dir,k)===path))throw Error('请先登记到共同营造资产库 '+f)
 }
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const [, ,cmd,q,land]=process.argv
 if(cmd==='推荐')console.log(JSON.stringify(recommend(q,land),null,2))
 else if(cmd==='检查')q?verify(resolve(q)):validate()
 else if(cmd==='源码'){
  const {SourceTextModule}=await import('node:vm')
  const dir=resolve(q),seen=new Set()
  function visit(path){
   if(seen.has(path))return
   seen.add(path)
   if(!/\.m?js$/.test(path)||path===root+'/原件.mjs')return
   const mod=new SourceTextModule(readFileSync(path,'utf8'),{identifier:path})
   for(const spec of mod.dependencySpecifiers)if(spec.startsWith('.'))visit(resolve(dirname(path),spec))
  }
  visit(resolve(dir,'city.js'))
  verify(dir,[...seen])
 }
 else if(cmd==='查询'){
  validate()
  for(const a of assets.filter(a=>Object.values(a).join(' ').includes(q||'')))console.log(a.file,a.entry,a.source,a.land,a.tags)
 }else throw Error('查询 [物件] / 推荐 地名 [地貌] / 检查 [目录]')
}
