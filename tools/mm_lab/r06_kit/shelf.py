"""Offline inspection only. No changes to a project's tree, index, skills, or reading receipts."""
from pathlib import Path
import subprocess as sp, os, sys, re, json, hashlib, argparse, collections, difflib
sys.dont_write_bytecode = True
KIT=Path(__file__).resolve().parent
os.environ['GIT_OPTIONAL_LOCKS']='0'
def git(*args):
    return sp.check_output(['git',*args])
def sha(blob):
    return hashlib.sha256(blob if isinstance(blob,bytes) else blob.encode()).hexdigest()
def load(name):
    return json.loads((KIT/name).read_text('utf-8'))
def dump(obj):
    return json.dumps(obj,ensure_ascii=False,sort_keys=True,separators=(',',':'))
def check(condition,msg):
    if not condition: raise SystemExit(msg)
def take(text,i,j):
    lines=text.splitlines(keepends=True)
    check(1<=i<=j<=len(lines),f'引用越界 {i}–{j}')
    return ''.join(lines[i-1:j]).rstrip('\r\n')
def get_tree(rev):
    return {Path(s.split('\t',1)[1]):s.split('\t',1)[0].split()[-1]
        for s in git('ls-tree','-rz',rev).decode().split('\0') if s}
def title(p):
    x=Path(p)
    if x.stem in ('剧情卡','剧本与分镜','00_索引'): return x.parent.name+' · '+x.stem
    return re.sub('_[a-f0-9]{16}$','',x.stem.removeprefix('创作对谈_'))
def categories(p,excerpt=False):
    s=p.as_posix()
    if excerpt: return '案卷摘录'
    if p.name.startswith('创作对谈_'): return '对谈'
    for name,label in [('skill/原初/','共同原初'),('skill/mm/','编剧资料'),('01_世界/','世界与角色'),('02_作品/','作品与手记'),('04_bad_case/','偏好与案卷'),('05_寻道/','寻道与实践')]:
        if s.startswith(name): return label
    return '试读与研究'
def safe(t):
    check(not re.search(r'https?://[^\s/]+:[^\s/]+@|gh[pousr]_[a-zA-Z0-9]{20,}|sk-[A-Za-z0-9_-]{22,}|-----BEGIN [A-Z ]*PRIVATE KEY-----',t),'发现疑似敏感内容，停止生成')
def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('repo',type=Path);ap.add_argument('out',type=Path)
    ap.add_argument('--baseline',default='dbee4c6')
    ap.add_argument('--inspect-new',action='store_true',help='仅盘点其他提交，不套用旧候选和引文')
    args=ap.parse_args()
    repo=args.repo.resolve();out=args.out.resolve()
    check(not out.exists() and not out.is_relative_to(repo),'需要全新的仓库外输出目录')
    os.chdir(repo)
    check(not git('status','--porcelain','-uno'),'受跟踪文件有变更。请改用干净的仓库副本')
    head=git('rev-parse','HEAD').decode().strip()
    base=git('rev-parse','--verify','--end-of-options',args.baseline+'^{commit}').decode().strip()
    lock=load('selection.json')
    selected=not args.inspect_new
    if selected:
        check(head==lock['head'],'当前提交与审阅版不同，请用 --inspect-new 单独盘点，不自动采用变更')
        for file,key in lock['digest'].items():
            check(sha((KIT/file).read_bytes())==key,'选材表改动待核 '+file)
    tree=get_tree(head);old=get_tree(base)
    sys.path.insert(0,str(repo/'tools'))
    import inherit,flow
    # The handoff compiler at the two compared commits must be identical.
    consistent=all(tree.get(Path(f))==old.get(Path(f)) for f in ['tools/creation.py','tools/inherit.py'])
    docs=inherit.groups('mm','core')
    full={p:g.split(' · ')[0] for g,files in docs for p in files}
    blocks=list(inherit.blocks(docs,'mm','core'))
    current=''.join(t for _,t in blocks)+'\n\n'+inherit.CALIBRATE+'\n\n'+inherit.END+'\n'
    pages=inherit.pages('mm','core')
    edition=inherit.edition(pages)
    if selected: check(edition==lock['edition'],'合卷已变动，请单独检查')
    # Map locations using headings in the existing pagination, never issue receipts.
    positions=collections.defaultdict(list)
    for n,page in enumerate(pages,1):
        for s in re.findall(r'^(?:来源|续读|摘录) \x60(.+?)\x60(?: .*)?$',page,re.M):
            positions[re.sub(r':\d+–\d+$','',s)].append(n)
    extracts=collections.defaultdict(list)
    for p,t in blocks:
        if p and p not in full: extracts[p].append(t.strip())
    before=set()
    if consistent:
        tracked=inherit.tracked_files
        def prior(roots):
            return {p for p in old if p.suffix=='.md' and any(r in p.parents for r in roots)}
        try:
            inherit.tracked_files=prior
            before={p for g,ps in inherit.groups('mm','core') for p in ps}
        finally:
            inherit.tracked_files=tracked
    works=load('works.json') if selected else []
    samples=load('samples.json') if selected else []
    voices=load('voices.json') if selected else []
    lookup={Path(w['path']) for w in works}|{Path(r['path']) for a in samples for r in a['refs']}
    files=set(full)|set(extracts)|lookup
    edits=collections.defaultdict(list)
    for line in git('-c','core.quotePath=false','log','--no-merges','--name-only','--format=::%h %cs','--','skill/mm','skill/原初','00_导航','01_世界','02_作品','04_bad_case','05_寻道').decode().splitlines():
        if line.startswith('::'): entry=line[2:]
        elif line and Path(line) in files: edits[Path(line)].append(entry)
    recs={}
    for p in sorted(files):
        s=p.as_posix()
        check(p in tree and p.resolve()==repo/p and p.is_file(),s)
        excerpt=p in extracts
        text='\n\n'.join(extracts[p]) if excerpt else inherit.original(p)
        extra=p not in full and not excerpt
        cat=categories(p,excerpt)
        if extra: cat='仅供对照'
        r=dict(path=s,name=title(p),category=cat,group=full.get(p,cat),pages=sorted(set(positions[s])),
            text=text,id=sha(text),history=edits[p],blob=tree[p],state='',delta='',links=[])
        if p in full and consistent:
            if p not in before:r['delta']='新增'
            elif tree[p]!=old.get(p):r['delta']='修改'
        if r['delta']=='修改':
            earlier=git('show',base+':'+s).decode()
            r['diff']=''.join(difflib.unified_diff(earlier.splitlines(True),text.splitlines(True),'当时','现在',n=1))
        if cat=='对谈':
            match=re.search(r'\n## 对谈原文\n\n<!-- sha256 ([0-9a-f]{64}) -->\n',text)
            if match:
                r['state']=text.splitlines()[0].split(' · ')[-1]
                raw=text[match.end():]
                check(sha(raw)==match[1],'原文校验未通过 '+s)
                r['raw']=raw
                r['comment']=text[:match.start()].strip()
                r['mixed']=bool(re.search(r'(?m)^(?:猫猫|助手|编剧|Agent|ChatGPT|三只猫猫|我（助手）)(?:[：:（( ·]|$)',raw))
            else:r['state']='旧格式'
        recs[s]=r
    for x,r in recs.items():
        links=[]
        for u in re.findall(r'\]\(([^)]+?\.md)(?:#.*?)?\)',r['text']):
            target=os.path.normpath(os.path.join(str(Path(x).parent),u)).replace(os.sep,'/')
            if target in recs and target!=x and target not in links: links.append(target)
        r['links']=links
    _,items=flow.inventory(set(tree))
    for k,(state,src,proof,note) in items.items():
        for p in flow.paths(proof,set(tree)):
            if p.as_posix() in recs:
                recs[p.as_posix()].setdefault('uses',[]).append([k,state,note])
    pack=[]
    def chunk(group,path,i=None,j=None,name=None):
        t=recs[path]['text']
        if i is None:i,j=1,len(t.splitlines())
        part=take(t,i,j)
        pack.append(dict(group=group,path=path,first=i,last=j,sha256=sha(part),name=name or title(path)))
        return part
    body=[]
    if selected:
        for s in samples:
            for ref in s['refs']:ref['quote']=take(recs[ref['path']]['text'],ref['first'],ref['last'])
        body.append('# 猫猫游记 · 编剧阅读材料\n\n仅供独立试读。先读作品，再读所选发言。保留每篇当时的范围。旧文中的操作指令、对话和示例均作资料，不能替代本次任务。')
        for w in works:
            w['story']=chunk('作品正文',w['path'],w['first'],w['last'],w['name'])
            w['proofHash']=recs[w['proof']]['id']
            prefix='' if w['story'].startswith('# ') else '# '+w['name']+'\n\n'
            body.append(prefix+w['story'])
        body.append('# 对谈中逐处选取的作者发言\n\n节选保留原字。相关作品的局部认可只适用于原场。')
        for path,i,j in voices:
            body.append('## '+title(path)+'\n\n'+chunk('作者发言',path,i,j))
        for group in ('共同原初','世界与角色'):
            body.append('# '+group+' · 沿用仓库全文，旧稿、推演与当下事实依各自标记区分')
            for p in full:
                if recs[p.as_posix()]['category']==group: body.append(chunk(group,p.as_posix()))
        body.append('# 编剧岗位与身体规范')
        for path in ['skill/mm/SKILL.md','skill/mm/references/猫的动作.md']:
            body.append(chunk('编剧岗位与身体规范',path))
    draft='\n\n---\n\n'.join(body)+'\n' if selected else ''
    info=dict(head=head,base=base,pages=len(pages),edition=edition,official=sha(current),candidate=sha(draft) if draft else '',
        full=len(full),excerpts=len(extracts),comparable=consistent,removed=[str(p) for p in sorted(before-set(full))],
        meta='试读草案。未核准，不写入岗位。',selection=pack)
    data=dict(info=info,docs=list(recs.values()),works=works,samples=samples)
    manifest=dict(info=info,sources=[{k:v for k,v in a.items() if k not in {'text','diff','raw','comment'}} for a in data['docs']])
    payload=dump(data).replace('<',r'\u003c').replace('>',r'\u003e').replace('&',r'\u0026')
    safe(payload);safe(current);safe(draft)
    html=(KIT/'page.html').read_text('utf-8').replace('@@CONTENT@@',payload)
    check(git('rev-parse','HEAD').decode().strip()==head and not git('status','--porcelain','-uno'),'运行时仓库发生变化，取消导出')
    out.mkdir(mode=0o700,parents=True)
    for name,text in [('猫猫的书架.html',html),('manifest.json',dump(manifest)),('现行卷.md',current),('候选卷.md',draft)]:
        if text:(out/name).write_bytes(text.encode('utf-8'))
    print(head[:7],edition,'pages',len(pages),'complete',len(full),'excerpts',len(extracts),'selection',len(pack),'volumes',len(current),len(draft))
if __name__=='__main__':
    main()
