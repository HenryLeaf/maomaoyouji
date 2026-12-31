import {build} from 'esbuild'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {views,times} from './atlas.js'
const js=await build({entryPoints:['city.js'],bundle:true,minify:true,write:false,legalComments:'none'})
const html=read('index.html','utf8').replace('/*CITY*/',()=>js.outputFiles[0].text.replace(/[ \t]+$/gm,""))
write('迟城.html',html+'\n<!--\n'+read('node_modules/three/LICENSE','utf8')+'\n-->\n')
const rows=views.map(([title,area,body,eye,aim,fov,pin,time=0],i)=>{
 if(!title||!area||!body||eye.length!==3||aim.length!==3||![...eye,...aim,fov].every(Number.isFinite)||eye.every((n,j)=>n===aim[j]))throw Error(title)
 return '| '+[i+1,title,area,times[time],body].join(' | ')+' |'
})
write('风物录.md','# 迟城 · 沙盘风物录\n\n[独立沙盘](迟城.html) · [尺度与设定边界](README.md)\n\n各景共用同一座城。表中光照供取景，季节可另选。\n\n| 序 | 风物 | 所在 | 光 | 见闻 |\n|---|---|---|---|---|\n'+rows.join('\n')+'\n')
