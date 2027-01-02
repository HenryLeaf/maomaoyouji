"""从逐轮保留的三份原卷生成可离线翻阅的试住簿，不改原卷。"""
import argparse
import html
import json
from pathlib import Path
import re

import review


def collect(folder, minimum=10):
    rounds = sorted(
        (p for p in folder.iterdir() if p.is_dir() and re.fullmatch(r'R[1-9][0-9]*|[0-9]{2,}', p.name)),
        key=lambda p: int(p.name.removeprefix('R')),
    )
    if not rounds:
        raise ValueError('需要 R1 开始的逐轮档案')
    series = []
    for i, path in enumerate(rounds, 1):
        if path.name not in (f'R{i}', f'{i:02d}'):
            raise ValueError(f'缺少 R{i}，请先补齐原卷')
        roles = []
        digest = None
        for role in review.ROLES:
            doc = path / (role + '.md')
            text = doc.read_text(encoding='utf-8')
            if digest is None:
                found = re.search(r'^构建 ([0-9a-f]{64})$', text, re.MULTILINE)
                if not found:
                    raise ValueError(f'{doc} 缺构建指纹')
                digest = found[1]
            review.read(doc, role, digest)
            lines = text.splitlines()
            start = next(j for j, line in enumerate(lines) if line.strip().startswith('|'))
            roles.append({'diary': chr(10).join(lines[2:start]).strip(), 'score': review.table(text)[2:]})
        full = sum(review.meets(row[1], minimum) for r in roles for row in r['score'])
        series.append({'hash': digest, 'roles': roles, 'full': full})
    return series


PAGE = r"""<!doctype html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>@CITY@ · 猫猫试住簿</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f6f1e7;color:#233f3d;font:16px/1.65 system-ui,sans-serif}
main{max-width:1180px;margin:0 auto;padding:32px 4vw}header{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap}
h1,h2,h3{font-family:serif;margin:0;font-weight:700}h1{font-size:clamp(30px,4vw,54px);letter-spacing:.04em}h2{font-size:23px}
small{font-size:13px;color:#566e68}strong{font-size:26px}header strong{font-size:48px;font-family:Georgia;color:#b74527}
button{font:inherit;cursor:pointer;background:none;color:inherit;border:0;border-radius:8px;padding:.25em .7em}
button:hover,button:focus-visible{outline:2px solid #a43b20} .active{background:#174f4f!important;color:white!important}
#rounds{display:flex;gap:8px;margin:20px 0 25px;overflow:auto;padding:3px}
#rounds button{min-width:72px;flex:1;background:#e9e1d3;font-size:13px;line-height:1.3;padding:12px 3px}
#rounds strong{display:block;font-family:Georgia;font-weight:500}
.grid{display:grid;grid-template-columns:1.3fr 1fr;align-items:start;gap:24px}
table{border-collapse:collapse;font-size:15px;width:100%;font-variant-numeric:tabular-nums}tr{border-bottom:1px solid #dad7ca}th{font-weight:500;text-align:left}thead th{text-align:center}
td{text-align:center;padding:4px}td button{width:100%;font-weight:bold;line-height:1.4;background:#ede3d0;min-width:42px}
.full{background:#d2e9dd;color:#134d47}.low{background:#f9d9c8;color:#843718}.unknown{background:#e7e2d8;color:#54615a}
aside{position:sticky;top:14px;background:#fffdf9;padding:22px 26px;border-radius:12px;box-shadow:0 2px 10px #56452a0b}
#point{white-space:pre-wrap}#diary{padding:18px 0;white-space:pre-wrap}details{border-top:1px solid #c8c6b7;margin-top:16px;padding:14px 0}summary{cursor:pointer;font-weight:bold}
#hash{font:12px/1.8 monospace;word-break:break-all;color:#69796c}#tabs{display:flex;gap:4px;margin-bottom:12px}
#tabs button{font-size:14px;background:#f0e9df}.current{background:#eee5d7}
@media(max-width:820px){.grid{display:block}aside{margin-top:18px;position:static}main{padding:20px 3vw}table{font-size:14px}th{max-width:145px}header strong{font-size:34px}td{padding:4px 2px}td button{padding:5px 2px}#rounds{margin:12px 0}}
</style>
<main><header><div><small>猫猫游记　 /　m3d</small><h1>@CITY@试住簿</h1></div><div><strong id="total"></strong> / 45 格达到 @MIN@ 分</div></header>
<nav id="rounds" aria-label="选择试住轮次"></nav>
<div class="grid"><section><table><thead><tr><th style="text-align:left">独立评分</th><th>编剧</th><th>画面</th><th>声音</th></tr></thead><tbody id="matrix"></tbody></table>
<small>点任一分数读原评。待验单列，每一格取自当轮原卷。</small></section>
<aside id="detail"><nav id="tabs"></nav><small id="role"></small><h2 id="title"></h2><p id="point"></p><small>这一轮想保留或改进的地方</small><p id="idea"></p><small id="change"></small>
<details><summary id="diaryTitle"></summary><div id="diary"></div></details>
<small>本轮离线地图 SHA-256</small><div id="hash"></div></aside></div></main>
<script>
const all=@DATA@,roles=['编剧猫 · mm','画面猫 · mm-dashi','声音猫 · mm-voice'],get=id=>document.getElementById(id)
let round=all.length-1,cat=0,item=9;
function button(where,label,action,cls=''){
 const b=document.createElement('button');b.textContent=label;b.className=cls;b.onclick=action;where.appendChild(b);return b
}
function render(){
 const doc=all[round],r=doc.roles[cat],row=r.score[item]
 get('total').textContent=doc.full;
 get('rounds').replaceChildren()
 all.forEach((d,i)=>{let b=button(get('rounds'),'第 '+(i+1)+' 轮',()=>{round=i;render()},i===round?'active':'');let a=document.createElement('strong');a.textContent=d.full;b.appendChild(a)})
 const strip=get('rounds'),picked=strip.querySelector('.active')
 strip.scrollLeft=picked.offsetLeft-strip.offsetLeft-(strip.clientWidth-picked.clientWidth)/2
 get('matrix').replaceChildren()
 r.score.forEach((rec,i)=>{
  let tr=get('matrix').insertRow();if(i===item)tr.className='current'
  let th=document.createElement('th');th.scope='row';th.textContent=rec[0];tr.appendChild(th)
  doc.roles.forEach((a,j)=>{let score=a.score[i][1],cls=score==='待验'?'unknown':+score>=@MIN@?'full':'low'
   let el=button(tr.insertCell(),score,()=>{cat=j;item=i;render();if(innerWidth<=820)get('detail').scrollIntoView({block:'start'})},i===item&&j===cat?'active':cls)
   el.setAttribute('aria-label',roles[j]+' '+rec[0]+' '+score)})
 })
 get('tabs').replaceChildren()
 roles.forEach((n,i)=>button(get('tabs'),n.slice(0,2),()=>{cat=i;render()},cat===i?'active':''))
 get('role').textContent='第 '+(round+1)+' 轮　'+roles[cat]
 get('title').textContent=row[0]+'　'+row[1]+(row[1]==='待验'?'':' 分')
 get('point').textContent=row[2];get('idea').textContent=row[3]
 get('change').textContent='历次评分　'+all.map(d=>d.roles[cat].score[item][1]).join(' → ')
 get('diaryTitle').textContent=roles[cat].slice(0,3)+'的本轮日记'
 get('diary').textContent=r.diary
 get('hash').textContent=doc.hash
}
render()
</script></html>"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path, help='包含 R1、R2 等子目录的试住档案')
    parser.add_argument('output', type=Path)
    parser.add_argument('--city', required=True)
    parser.add_argument('--minimum', type=int, choices=range(1, 11), default=10,
                        help='逐格下限，与 review.py 相同')
    args = parser.parse_args()
    if args.output.suffix.lower() != '.html' or args.output.name in ('city.html', args.city + '.html'):
        parser.error('请指定独立的试住簿 HTML 文件，保留原有地图')
    try:
        series = collect(args.folder, args.minimum)
        data = json.dumps(series, ensure_ascii=False).replace('<', chr(92) + 'u003c')
        page = PAGE.replace('@MIN@', str(args.minimum)).replace('@DATA@', data).replace('@CITY@', html.escape(args.city))
        args.output.write_text(page, encoding='utf-8')
    except (OSError, ValueError) as error:
        parser.error(str(error))
    print([r['full'] for r in series])


if __name__ == '__main__':
    main()
