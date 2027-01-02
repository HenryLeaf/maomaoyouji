"""从任意工作目录运行。只处理选中的城市，默认只检查。"""
from pathlib import Path
from subprocess import run,PIPE,STDOUT
import argparse,sys
root=Path(__file__).resolve().parents[1]
def command(where,args):
    result=run(args,cwd=where,stdout=PIPE,stderr=STDOUT,text=True,errors="replace")
    if result.returncode:
        print(result.stdout[-3000:])
        raise SystemExit(result.returncode)
    return result.stdout
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('towns',nargs='*')
    p.add_argument('--build',action='store_true',help='通过检查后重建，山下镇同步更新发布文件')
    p.add_argument('--install',action='store_true',help='按本城锁文件安装依赖')
    args=p.parse_args()
    towns={d.name:d for d in root.iterdir() if (d/'build.mjs').is_file()}
    towns['山下镇']=next(root.glob('云山州/*/源码/v03/atlas'))
    for name in args.towns or sorted(towns):
        if name not in towns:p.error('可用地点 '+'、'.join(towns))
        folder=towns[name]
        hill=name=='山下镇'
        base=folder.parent if hill else folder
        if not hill:command(root,['node','--experimental-vm-modules','共同营造/资产.mjs','源码',name])
        if args.install:command(base,['npm','ci','--no-audit','--no-fund'])
        if hill and (args.build or not (folder/'grid.bin').exists()):
            for script in ['map.py','plate.py']:command(folder,[sys.executable,script])
        tests=sorted(f.name for f in folder.glob('*.test.js'))
        if tests:command(folder,['node','--test',*tests])
        if (folder/'check.mjs').exists():command(folder,['node','check.mjs'])
        if not args.build:
            print(name,'源码检查通过',flush=True)
            continue
        command(folder,['node','build.mjs'])
        path=next(base.parent.parent.glob('*沙盘.html')) if hill else folder/(name+'.html')
        built=(folder/'map.html') if hill and args.build else path
        html=built.read_text()
        if 'nan.v1.' not in html or '/*CITY*/' in html:raise RuntimeError(name+' 离线包待重建')
        if hill and args.build:
            tmp=path.with_suffix('.html.new')
            with tmp.open('x') as f:f.write(html)
            tmp.replace(path)
        print(name,'检查通过',path.stat().st_size,'字节',flush=True)
    if not args.towns:command(root,['node','--test','共同营造/自检.test.mjs','共同营造/河岸.test.mjs','共同营造/引擎.test.mjs','共同营造/择址.test.mjs'])
if __name__=='__main__':main()
