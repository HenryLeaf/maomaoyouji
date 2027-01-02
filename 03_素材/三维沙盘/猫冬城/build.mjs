import {common} from '../共同营造/尺度.mjs'
import {lights,seasons} from './river.js'
import {build} from 'esbuild'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {views,riverViews} from './views.js'
import {sites} from './atlas.js'
const js=await build({...common,entryPoints:['city.js'],bundle:true,minify:true,write:false})
const html=read('index.html','utf8').replace('/*CITY*/',()=>js.outputFiles[0].text.replace(/[ \t]+$/gm,""))
function section(label,list){
 const rows=list.map(([title,area,body,eye,aim,fov,after,time,season],i)=>{
  if(!title||!area||!body||eye.length!==3||aim.length!==3||![...eye,...aim,fov].every(Number.isFinite)||eye.every((n,j)=>n===aim[j]))throw Error(title)
  return '| '+[i+1,title,area,lights[time||0],seasons[season??0],body,after||''].join(' | ')+' |'
 })
 return '## '+label+'\n\n| 序 | 风物 | 所在 | 光 | 推荐时节 | 见闻 | 雪融以后 |\n|---|---|---|---|---|---|\n'+rows.join('\n')+'\n'
}
// The list only needs the relative eye and aim. Terrain supplies elevation in the browser.
const river=riverViews(sites.map(([label,x,z])=>[label,x,0,z]))
const catalogue=section('州城与江弯 · 七十一景',river)+'\n'+section('旧城近景 · 十八景',views)
write('猫冬城.html',html+'\n<!--\n'+read('node_modules/three/LICENSE','utf8')+'\n-->\n')
write('风物录.md','# 猫冬城 · 沙盘风物录\n\n取材及试摆边界见 [说明](README.md)。此表由 views.js 生成。\n\n'+catalogue)
