import {build} from 'esbuild'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {views} from './views.js'
const js=await build({entryPoints:['city.js'],bundle:true,minify:true,write:false})
const html=read('index.html','utf8').replace('/*CITY*/',()=>js.outputFiles[0].text.replace(/[ \t]+$/gm,""))
write('猫冬城.html',html+'\n<!--\n'+read('node_modules/three/LICENSE','utf8')+'\n-->\n')
const rows=views.map(([title,area,body,eye,aim,fov,after,time],i)=>{
 if(!title||!area||!body||eye.length!==3||aim.length!==3||![...eye,...aim,fov].every(Number.isFinite)||eye.every((n,j)=>n===aim[j]))throw Error(title)
 return '| '+[i+1,title,area,['晴昼','斜阳','月夜'][time||0],body,after||''].join(' | ')+' |'
})
write('风物录.md','# 猫冬城 · 沙盘风物录\n\n取材及试摆边界见 [说明](README.md)。此表由 views.js 生成。\n\n| 序 | 风物 | 所在 | 光 | 见闻 | 雪融以后 |\n|---|---|---|---|---|---|\n'+rows.join('\n')+'\n')
