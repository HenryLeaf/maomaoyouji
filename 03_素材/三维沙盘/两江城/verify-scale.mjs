// 读取项目的外部原件。文档表头、语法或量法变化时停止构建，请先复核。
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {strict as assert} from 'node:assert'
import {standardCat,vessels,gangway} from './vessels.js'
import {pierRamp} from './basin.js'
import {fittings,courtyard,quayWalk} from './fittings.js'

export function verifyScale(doc=readFileSync(new URL('../../../01_世界/器物设定/南国底层器物设定_v0.1.md',import.meta.url),'utf8')){
  const result=doc.match(/本文按 \*\*H＝([\d.]+) cm/)
  assert.ok(result,'找不到统一量法')
  const H=Number(result[1])/100
  const rows=doc.split('\n').filter(s=>s.startsWith('|')).map(row=>row.split('|').map(s=>s.replaceAll('*','').trim()))
  function spec(label,col=2){
    const row=rows.find(row=>row[1]===label)
    assert.ok(row,'缺少条目 '+label)
    return row[col]
  }
  function check(name,series,actual,unit=H){
    assert.equal(series.length,actual.length,name)
    series.forEach((s,i)=>{
      const [lo,hi=lo]=s.trim().split(/[–—]/).map(Number)
      assert.ok(actual[i]>=lo*unit-1e-7&&actual[i]<=hi*unit+1e-7,
        name+' 第'+(i+1)+'项与器物设定不符')
    })
  }
  function ratios(key,...values){
    check(key,spec(key).split('×').map(t=>t.replace(' H','')),values)
  }
  ratios('肩高（地面至肩背背线）',standardCat.shoulder)
  ratios('鼻尖至尾根',standardCat.length)
  ratios('坐姿头顶高',standardCat.seated)
  const {doorW,doorH,rise,run,cupW,cupH,foot,trayW,trayD,trayH,ear,table}=fittings
  const slope=spec('台阶',3).match(/坡长 ≥([\d.]+) 倍高差/)
  assert.ok(slope&&courtyard.span>=Number(slope[1])*courtyard.drop,'树院缓坡不符合器物设定')
  for(const {span,drop} of [
    {span:quayWalk.span,drop:quayWalk.top-quayWalk.base},
    ...[2,3].map(i=>({span:pierRamp(i).length,drop:pierRamp(i).climb}))
  ])assert.ok(span>=Number(slope[1])*drop,'码头坡道不符合器物设定')
  ratios('盏口外径',cupW)
  ratios('盏高',cupH)
  ratios('圈足径',foot)
  ratios('托盘长×宽×厚',trayW,trayD,trayH)
  ratios('托耳高',ear)
  for(const [key,values] of [['猫门（小门/门下小扇）',[doorW,doorH]],['台阶',[rise,run]],['台阶',[quayWalk.rise,quayWalk.run]],['台阶',[courtyard.drop/courtyard.steps,run]],['矮案',[table]]]){
    const series=Array.from(spec(key).matchAll(/([\d.]+–[\d.]+) H/g),m=>m[1])
    check(key,series,values)
  }
  for(const [key,kind] of [['小渔舟','skiff'],['摆渡船','ferry'],['客船/宿船','passenger'],['货船','cargo']]){
    const ship=vessels[kind]
    check(key,spec(key).split('×').map(s=>s.split(' ')[0]),[ship.length,ship.width,ship.depth],1)
    check(key,[spec(key,3).split(' ')[0]],[ship.draft],1)
  }
  const board=doc.match(/跳板：长 ([\d.–]+) m，宽 ([\d.]+) m，厚 ([\d.]+) cm；板面每 ([\d.–]+) cm/)
  assert.ok(board,'缺跳板依据')
  check('跳板',board.slice(1),[gangway.length,gangway.width,gangway.thickness*100,gangway.tread*100],1)
  return createHash('sha256').update(doc).digest('hex')
}
