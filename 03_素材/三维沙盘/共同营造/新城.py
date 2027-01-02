"""新建米制试尺场。只创建不存在的目录，不写世界书。"""
from pathlib import Path
import argparse,re,json,subprocess
root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('name')
parser.add_argument('--land',choices=['河谷','坡岸','水湾','江洲'])
parser.add_argument('--seed',type=int,default=1)
args=parser.parse_args()
name=args.name
if not re.fullmatch('[一-龥]{2,10}',name) or name=='山下镇':parser.error('请用未占用的中文地名')
city=root/name
# 查库失败不得留下空城。
tool=root/'共同营造'/'资产.mjs'
plan=subprocess.check_output(['node',tool,'推荐',name,args.land or '通用'],text=True)
print('先取用', '、'.join(json.loads(plan)['versions']))
city.mkdir()
(city/'资产清单.json').write_text(plan)
for f in ['package.json','package-lock.json']:
    (city/f).write_text((root/'迟城'/f).read_text().replace('"name": "chicheng"','"name": "new-town"').replace('迟城 · 猫眼行路和四季榆荫的离线三维沙盘',name+' · 试尺').replace('node check.mjs','node --test flight.test.js'))
(city/'flight.js').write_text("export * from '../共同营造/行路.js'\n")
test=(root/'猫冬城'/'flight.test.js').read_text()
(city/'flight.test.js').write_text(test.replace('cam.position.y-.47','cam.position.y-.247'))
for filename in ['build.mjs','city.js']:
    (city/filename).write_text((root/'共同营造'/(filename+'.in')).read_text().replace('TOWNNAME',name))
(city/'README.md').write_text('# '+name+' · 米制试尺场\n\n先核地点与地理依据。在 city.js 中替换坡面、街屋、居民和机位，保留尺度原件与检查。\n')
print(city)

if args.land:
    config=dict(kind=args.land,seed=args.seed,years=3,omit=[],style={})
    (city/'地方.json').write_text(json.dumps(config,ensure_ascii=False,indent=2)+'\n')
    (city/'city.js').write_text((root/'共同营造'/'岸城.js.in').read_text().replace('TOWNNAME',name))
    (city/'check.mjs').write_text((root/'共同营造'/'岸检.mjs.in').read_text())
    (city/'README.md').write_text('# '+name+' · '+args.land+'试建\n\n按[共同营造](../共同营造/README.md)核对原件。地方.json 只给试建初值，非世界设定。\n')

    if args.land=='江洲':
        config.update(load=0,plots=[[-15,0],[-16,6],[14,0],[15,6]])
        (city/'地方.json').write_text(json.dumps(config,ensure_ascii=False,indent=2)+'\n')
        (city/'city.js').write_text((tool.parent/'江洲.js.in').read_text().replace('TOWNNAME',name))
        (city/'check.mjs').write_text("import {island} from '../共同营造/资产库/洲岸.mjs'\nimport {readFileSync} from 'node:fs'\nisland(JSON.parse(readFileSync('地方.json')))\n")
