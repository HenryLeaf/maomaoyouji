import {common} from '../共同营造/尺度.mjs'
import {build} from 'esbuild'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {views,waters} from './map.js'

import {verifyScale} from './verify-scale.mjs'
console.log('尺度原件',verifyScale())
const {outputFiles}=await build({...common,entryPoints:['city.js'],bundle:true,write:false,minify:true})
const script=outputFiles[0].text.replace(/[ \t]+$/gm,'')
const template=read('index.html','utf8')
const entry=/<script>\/\*CITY\*\/[^<]*<\/script>/
if(!entry.test(template))throw Error('未找到沙盘入口')
const html=template.replace(entry,()=>'<script>'+script+'</script>')
write('两江城.html',html+'\n<!--\n'+read('node_modules/three/LICENSE','utf8')+'\n-->\n')
const rows=views.map(({title,area,note,water,light},i)=>
  '| '+[i+1,title,area,water==null?'沿用':waters[water].name,light==null?'沿用':['晴昼','夕照','灯夜'][light],note||'随水位变化'].join(' | ')+' |')
write('风物录.md','# 两江城 · 沙盘风物录\n\n[沙盘说明与出处](README.md) · 本表由 map.js 生成。\n\n| 序 | 风物 | 所在 | 水位 | 时辰 | 图注 |\n|---|---|---|---|---|---|\n'+rows.join('\n')+'\n')
