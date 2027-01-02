import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
export function measure(text=readFileSync(new URL('../../../01_世界/器物设定/南国底层器物设定_v0.1.md',import.meta.url),'utf8')){
 const rows=text.split('\n').map(s=>s.split('|').map(t=>t.replaceAll('*','').trim()))
 function field(name){
  const cells=rows.filter(r=>r[1]===name)
  assert.equal(cells.length,1,name)
  return cells[0][2]
 }
 const H=Number(text.match(/本文按 \*\*H＝([\d.]+) cm/)?.[1])/100
 assert(H>0 && Number.isFinite(H),'成年猫肩高')
 const ratio=name=>Number(field(name).match(/^([\d.]+) H/)?.[1])*H
 const hydrostatics={}
 const boat=name=>{
  const find=key=>{
   const entries=rows.filter(r=>r[1]===key&&r[2].includes('×'))
   assert.equal(entries.length,1,key)
   return entries[0]
  }
  const model=find(name+'样船'),range=find(name)
  const dims=model[2].split('×').map(Number)
  const [length,width,depth]=dims,draft=Number(model[3])
  assert.equal(dims.length,3)
  const limits=range[2].split('×')
  assert.equal(limits.length,3)
  limits.forEach((v,i)=>{
   const [lo,hi=lo]=v.trim().replace(/ m$/,'').split('–').map(Number)
   assert(dims[i]>=lo&&dims[i]<=hi,name+' 超出第 '+(i+1)+' 项尺寸')
  })
  const [tare,payload,block]=model.slice(4,7).map(Number)
  assert(draft>0&&draft<depth&&draft===parseFloat(range[3]),name+' 吃水')
  assert(tare>0&&payload>0&&block>0&&block<=1&&tare+payload<=1000*length*width*draft*block,name+' 排水预算')
  hydrostatics[name]={tare,payload,block}
  return {length,width,depth,draft}
 }
 const board=text.match(/跳板：长 ([\d.]+)–([\d.]+) m，宽 ([\d.]+) m，厚 ([\d.]+) cm；板面每 ([\d.]+)–([\d.]+) cm/)
 assert(board,'缺跳板')
 const [short,long,clear,thick,lo,hi]=board.slice(1).map(Number)
 const gangway={length:(short+long)/2,width:clear,thickness:thick/100,tread:(lo+hi)/200}
 assert(short<=long&&lo<=hi&&clear>=.60,'负篓过渡')
 const [w1,w2,h1,h2]=[...field('大门/店门（木格门）').matchAll(/([\d.]+)–([\d.]+) H/g)].flatMap(a=>a.slice(1).map(n=>n*H))
 const spec={hydrostatics,shoulder:H,head:ratio('头宽（两颊最宽）'),length:ratio('鼻尖至尾根'),tail:ratio('尾长（尾根至尾尖）'),
  sange:Number(text.match(/三更：H≈([\d.]+) cm/)?.[1])/100,door:{w1,w2,h1,h2},gangway,
  solo:boat('独舟'),skiff:boat('小渔舟'),family:boat('家用小舟'),smallFerry:boat('小渡船'),
  ferry:boat('大渡船'),passenger:boat('长途客船'),cargo:boat('货船')}
 const check=o=>Object.values(o).forEach(v=>typeof v==='object'?check(v):assert(Number.isFinite(v)&&v>0,'尺度缺项'))
 check(spec)
 assert(w1<w2&&h1<h2&&spec.ferry.draft<spec.ferry.depth)
 return spec
}
export const dimensions=measure()
export const common={loader:{'.css':'text'},plugins:[{name:'nanguo',setup(b){b.onLoad({filter:/原件[.]mjs$/},()=>({contents:'export default '+JSON.stringify(dimensions)}))}}],nodePaths:[process.cwd()+'/node_modules',process.cwd()+'/../node_modules']}
