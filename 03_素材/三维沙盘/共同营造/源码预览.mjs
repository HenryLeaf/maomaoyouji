// 只在本机按需读源码。无捆绑、缓存写入或输出文件。
import {createServer} from 'node:http'
import {readFileSync,realpathSync} from 'node:fs'
import {resolve,dirname,basename} from 'node:path'
import {fileURLToPath} from 'node:url'
import {dimensions} from './尺度.mjs'
import {verify} from './资产.mjs'
const common=dirname(fileURLToPath(import.meta.url)),name=process.argv[2]
if(!/^[一-龥]{2,10}$/.test(name))throw Error('请指定中文地点')
const dir=resolve(common,'..',name),three=dir+'/node_modules/three'
verify(dir)
const index=`<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="data:,"><title>${name} · 源码预览</title>
<style>body{margin:0;overflow:hidden}#clock{position:fixed;bottom:15px;left:15px}.clean button{display:none}</style>
<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>
<body><button hidden id="reset">复位</button><button hidden id="clear">净览</button><button hidden id="map">舆图</button><button hidden id="book">风物录</button><button id="clock">换个时辰</button>
<script type="module" src="/town/city.js"></script>`
const server=createServer((req,res)=>{
 try{
  if(req.headers.host!=='127.0.0.1:'+server.address().port)throw Error()
  const path=decodeURIComponent(req.url.split('?')[0])
  res.setHeader('Cache-Control','no-store')
  if(path==='/'){res.setHeader('Content-Type','text/html;charset=utf-8');return res.end(index)}
  const [,prefix,...parts]=path.split('/')
  const base=new Map([['town',dir],['共同营造',common],['three',three]]).get(prefix)
  if(!base||!parts.length||parts.some(s=>s.startsWith('.')||!s))throw Error()
  const f=realpathSync(resolve(base,...parts))
  if(!f.startsWith(base+'/')||!/[.](m?js|css|json)$/.test(basename(f)))throw Error()
  res.setHeader('Content-Type','text/javascript;charset=utf-8')
  if(f===common+'/原件.mjs')return res.end('export default '+JSON.stringify(dimensions))
  const source=readFileSync(f,'utf8')
  res.end(f.endsWith('.css')?'export default '+JSON.stringify(source):f.endsWith('.json')?'export default '+JSON.stringify(JSON.parse(source)):source)
 }catch{res.writeHead(404);res.end()}
})
server.listen(Number(process.argv[3]||0),'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/'))
