import {common} from '../共同营造/尺度.mjs'
import {build} from 'esbuild'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {places} from './places.js'
const js=await build({...common,entryPoints:['city.js'],bundle:true,minify:true,write:false})
const html=read('index.html','utf8').replace(/\/\*CITY\*\/[^<]*/,()=>js.outputFiles[0].text.replace(/[ \t]+$/gm,""))
write('衔蝉城.html',html+'\n<!--\n'+read('node_modules/three/LICENSE','utf8')+'\n-->\n')
const refs={'世界书':'01_世界/《猫猫游记》世界书.md','顺水六州':'01_世界/风物志·顺水六州.md','岁时记':'01_世界/风物志·南国岁时记.md','饮馔':'01_世界/风物志·香盏肆与南国饮馔.md','再高一点':'02_作品/风物志/衔蝉城/再高一点/剧情卡.md','晒席':'02_作品/风物志/片段卡/段-005_衔蝉城_晒席.md'}
const rows=places.map(([title,area,body,key,x,y,,,f,n],i)=>{
 if(!refs[key]||!f)throw Error(title)
 return '| '+[i+1,title,area,x+'，'+y,n?'夜':'昼',body,(i>=21?'试摆 · ':'')+'['+key+'](../../../'+refs[key]+')'].join(' | ')+' |'
})
write('风物录.md','# 衔蝉城 · 沙盘风物录\n\n与地图共用 places.js。坐标为试摆锚点，东、北为正，原下街中线为零，江岸位于其南，近岸主埠北坐标为 -134。昼夜指推荐光照。城后是平原与低丘，最高处仍是蝉宫。江边与缓坡上屋舍密布，曲坡与北岗同出一丘。第 20、21 景看临江的曲坡。第 22 至 25 景沿江转入内陆，包含试摆的北麓市街。第 26 景回看沿江灯市，第 27 景回到香盏肆窗边。第 28、29 景试看城西阵雨和市街树荫。第 30 至 37 景在江上、南岸、东坡与北岗之间。第 38 至 40 景从坡脚、坡顶和高处看东坡陡巷。第 41 至 44 景看半坡香盏肆、第一弯的亭子和坡顶重阁。第 45 景与第 40 景可同机位对照原坡与石巷。第 46 景俯看三道回头弯和屋间窄阶。第 47 至 49、52 景看香盏肆楼上的南窗与檐瓦，第 50、51 景在木埠下水阶，第 53、54 景从幌边与门洞抬头看城。第 55 景从南岸木埠隔江看灯。第 9 景能收放小筐，第 11、53 景可赶旗，第 38 至 44 景和第 46 景能沿石巷漫游。街巷形制、猫的数量与花纹均为沙盘试摆。衔蝉城比两江城更大、更繁华，具体尺度仍待核。记录摘意与模型试摆并列，器具外观、视点、街坊位置皆为推演。《再高一点》《晒席》取自剧情卡，未作正典定案。\n\n| 序 | 风物 | 所在 | 东，北 | 光 | 见闻 | 依据 |\n|---|---|---|---|---|---|---|\n'+rows.join('\n')+'\n')
