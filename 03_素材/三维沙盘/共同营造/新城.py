"""新建米制试尺场。只创建不存在的目录，不写世界书。"""
from pathlib import Path
import argparse,re
root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('name')
name=parser.parse_args().name
if not re.fullmatch('[一-龥]{2,10}',name) or name=='山下镇':parser.error('请用未占用的中文地名')
city=root/name
city.mkdir()
for f in ['package.json','package-lock.json']:
    (city/f).write_text((root/'迟城'/f).read_text().replace('"name": "chicheng"','"name": "new-town"').replace('迟城 · 猫眼行路和四季榆荫的离线三维沙盘',name+' · 试尺').replace('node check.mjs','node --test flight.test.js'))
(city/'flight.js').write_text("export * from '../共同营造/行路.js'\n")
test=(root/'猫冬城'/'flight.test.js').read_text()
(city/'flight.test.js').write_text(test.replace('cam.position.y-.47','cam.position.y-.247'))
for filename in ['build.mjs','city.js']:
    (city/filename).write_text((root/'共同营造'/(filename+'.in')).read_text().replace('TOWNNAME',name))
(city/'README.md').write_text('# '+name+' · 米制试尺场\n\n先核地点与地理依据。在 city.js 中替换坡面、街屋、居民和机位，保留尺度原件与检查。\n')
print(city)
