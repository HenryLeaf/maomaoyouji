import {common} from '../共同营造/尺度.mjs'
import {build} from 'esbuild'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {views} from './guide.js'
import {times,seasons} from './atlas.js'
const js=await build({...common,entryPoints:['city.js'],bundle:true,minify:true,write:false,legalComments:'none'})
const html=read('index.html','utf8').replace('/*CITY*/',()=>js.outputFiles[0].text.replace(/[ \t]+$/gm,""))
write('迟城.html',html+'\n<!--\n'+read('node_modules/three/LICENSE','utf8')+'\n-->\n')
const rows=views.map(([title,area,body,eye,aim,fov,pin,time=0,season],i)=>{
 if(!title||!area||!body||eye.length!==3||aim.length!==3||![...eye,...aim,fov].every(Number.isFinite)||eye.every((n,j)=>n===aim[j]))throw Error(title)
 return '| '+[i+1,'['+title+'](迟城.html#'+(i+1)+')',area,[seasons[season],times[time]].filter(Boolean).join(' · '),body].join(' | ')+' |'
})
write('风物录.md','# 迟城 · 沙盘风物录\n\n[独立沙盘](迟城.html) · [尺度与设定边界](README.md)\n\n点景名可直达。接春席从暮春起，树上的雨从盛夏起，扫瓦从深秋起，其余各景沿用当前季节。\n\n也可以去串门。先在[窗下](迟城.html#home-81-3)卧一会儿，再去[砚铺的案边](迟城.html#home-76-2)。\n\n| 序 | 风物 | 所在 | 起景 | 见闻 |\n|---|---|---|---|---|\n'+rows.join('\n')+'\n')
