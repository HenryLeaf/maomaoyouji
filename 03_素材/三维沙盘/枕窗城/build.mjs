import {build,version} from 'esbuild'
import {readFileSync} from 'node:fs'
import {common} from '../共同营造/尺度.mjs'
import {incremental} from '../共同营造/增量.mjs'
await incremental('枕窗城.html',version,async()=>{
const js=await build({...common,metafile:true,entryPoints:['city.js'],minify:true,bundle:true,write:false})
const license=readFileSync('node_modules/three/LICENSE','utf8')
const html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>云山州 · 枕窗城</title><style>body{margin:0;overflow:hidden}button{font:inherit}#clock{position:fixed;bottom:15px;left:15px}.clean button{display:none}</style><body><button hidden id="reset">复位</button><button hidden id="clear">净览</button><button hidden id="map">舆图</button><button hidden id="book">风物录</button><button hidden id="clock">换个时辰</button><script>'+js.outputFiles[0].text.replace(/[ \t]+$/gm,'')+'</script><!--'+license+'-->'
return {html,inputs:Object.keys(js.metafile.inputs).map(name=>name.split(' with {')[0])}
})
