import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
import {common} from '../../共同营造/尺度.mjs'
const js=await build({...common,entryPoints:['walk.js'],bundle:true,minify:true,write:false,legalComments:'inline'})
const license=readFileSync(new URL('../LICENSE',import.meta.resolve('three')),"utf8")
const page=readFileSync('index.html','utf8').replace('/*RAIN*/',()=>js.outputFiles[0].text.replace(/[ \t]+$/gm,'').replace(/<\/script/gi,'<\\/script'))
writeFileSync('衔蝉城·雨巷.html',page.replace('</head>',()=>'<!--\n'+license+'-->\n</head>'))
