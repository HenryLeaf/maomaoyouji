import {common} from '../../../../../共同营造/尺度.mjs'
import {build} from 'esbuild'
import {readFileSync as read,writeFileSync} from 'node:fs'
const js=await build({...common,entryPoints:['terrain.js'],bundle:true,minify:true,write:false})
const html=read('template.html','utf8').replace('@@BENCH@@',()=>read('bench.bin').toString('base64')).replace('@@DEM@@',()=>read('grid.bin').toString('base64')).replace('@@TEX@@',()=>read('relief.jpg').toString('base64')).replace('SCRIPT',()=>js.outputFiles[0].text)+'\n<!--\n'+read('../node_modules/three/LICENSE','utf8')+'\n-->'
writeFileSync('map.html',html.replace(/[ \t]+$/gm,''))
