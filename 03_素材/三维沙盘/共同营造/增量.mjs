import {verify} from './资产.mjs'
// New towns only. Cache is advisory and lives inside the ignored dependency tree.
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,renameSync,existsSync} from 'node:fs'
import {dimensions} from './尺度.mjs'
const digest=data=>createHash('sha256').update(data).digest('hex')
function key(paths,buildVersion){
 const h=createHash('sha256')
 h.update(JSON.stringify([dimensions,buildVersion,process.version]))
 for(const path of paths)h.update(JSON.stringify([path,digest(readFileSync(path))]))
 return h.digest('hex')
}
export async function incremental(output,version,make){
 verify(process.cwd())
 const cache='node_modules/.m3d.json'
 try{
  const old=JSON.parse(readFileSync(cache,'utf8'))
  if(existsSync(output)&&old.content===digest(readFileSync(output))&&old.source===key(old.paths,version)){
   verify(process.cwd(),old.inputs)
   console.log('输入和成品未变，跳过打包');return
  }
 }catch(e){if(e.code!=='ENOENT'&&!(e instanceof SyntaxError))throw e}
 const {html,inputs}=await make()
 verify(process.cwd(),inputs)
 const paths=[...new Set([...inputs,'package-lock.json','build.mjs','node_modules/three/LICENSE','../共同营造/尺度.mjs','../共同营造/增量.mjs'])].sort()
 const state={inputs,paths,source:key(paths,version),content:digest(html)}
 writeFileSync(output+'.building',html)
 renameSync(output+'.building',output)
 writeFileSync(cache,JSON.stringify(state))
}
