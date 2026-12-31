"use strict";
const $=id=>document.getElementById(id), S=$('world'), P=$('panel'), M=$('modal'), base=JSON.parse($('seed').textContent), copy=o=>JSON.parse(JSON.stringify(o)), W=1920,H=1080;
const esc=s=>String(s??'').replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a])), round=a=>Math.round(a*10)/10,clip=(a,l,h)=>Math.max(l,Math.min(h,a)),pt=a=>a.map(round).join(' '), dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const K={reach:'江段标注',country:'国名',city:'州府',town:'城镇与地标',land:'地貌',water:'水域标注',river:'江河',range:'山脉',lake:'湖泊',island:'岛屿',sea:'海岸',joint:'汇流节点',path:'路线',region:'范围'};
const L={country:'国名',city:'州与州府',town:'城镇与地标',land:'山脉与地貌',water:'江河湖海',path:'路线与范围'}, group=k=>({reach:'city',range:'land',river:'water',lake:'water',sea:'water',island:'water',joint:'water',region:'path'}[k]||k);
let D=copy(base),hist=[],future=[],sel='',mode='edit',side='',focus=-1,toolPts=[],newData={},drag=null,view={x:W/2,y:H/2,z:1},hide=new Set(),timer,offsetOnly=false;
const key='mm-geo:v1:'+location.pathname+':'+(base.uid||'3010ab8');
const get=id=>D.items.find(o=>o.id===id),loc=a=>typeof a==='string'?[get(a).x,get(a).y]:a, vertices=o=>o.v.map(loc),closed=k=>['lake','island','region'].includes(k),links=id=>D.items.filter(o=>o.v?.includes(id)),idgen=()=>'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
function check(d){
 if(!d||d.format!=='mm-atlas-1'||!Array.isArray(d.items)||d.items.length>2000)throw Error('请使用地图导出的工程文件');
 const str=x=>typeof x==='string'&&x.length<=4096,num=x=>Number.isFinite(x)&&Math.abs(x)<=10000,xy=p=>Array.isArray(p)&&p.length===2&&p.every(num),l=new Set();
 for(const o of d.items){
 if(!o||typeof o.id!=='string'||!/^[a-zA-Z0-9_-]{1,50}$/.test(o.id)||!Object.hasOwn(K,o.k)||l.has(o.id)||!str(o.n)||['p','note','tag'].some(k=>o[k]!=null&&!str(o[k])))throw Error('地名或编号有误');
 l.add(o.id);
 if(['dx','dy','angle','tx','ty','size','w'].some(k=>o[k]!=null&&!num(o[k])))throw Error('样式参数有误');
 if(!['range','river','lake','sea','island','path','region'].includes(o.k)){if(!xy([o.x,o.y])||o.v!=null)throw Error('点位有误')}
 else if(!xy([o.lx,o.ly])||!Array.isArray(o.v)||o.v.length<(closed(o.k)?3:2)||o.v.length>800||o.arrows&&!Array.isArray(o.arrows))throw Error('线或面数据有误')
 }
 let count=0;
 for(const o of d.items)for(const a of o.v||[]){if(++count>10000||!(xy(a)||typeof a==='string'&&d.items.some(i=>i.id===a&&!i.v)))throw Error('共用节点有误')}
 if(!Array.isArray(d.unplaced)||d.unplaced.some(a=>!str(a.n)||!str(a.p)))throw Error('图外地名有误');
 return d
}
try{let prev=localStorage.getItem(key);if(prev)D=check(JSON.parse(prev))}catch{}
function notice(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2800)}
function persist(){try{localStorage.setItem(key,JSON.stringify(D));$('storage').textContent='本机已暂存'}catch{$('storage').textContent='请导出保存'} }
let keyOfCities='';
function quick(){
 const cities=D.items.filter(o=>o.k==='city');
 const key=cities.map(o=>[o.id,o.p,o.n].join('|')).join('/');
 if(key===keyOfCities)return;
 keyOfCities=key;
 $('quick').innerHTML=cities.map(o=>'<button data-jump="'+o.id+'"><small>'+esc(o.p||'州府')+'</small>'+esc(o.n)+'</button>').join('')
}
function actions(){quick();$('undo').disabled=!hist.length;$('redo').disabled=!future.length}
function record(orig){if(JSON.stringify(orig)===JSON.stringify(D))return;hist.push(orig);if(hist.length>100)hist.shift();future=[];persist();actions()}
function change(fn){const d=copy(D);fn();record(d);paint()}
function restore(next=false){
 const a=next?future:hist,b=next?hist:future;
 if(a.length){b.push(D);D=a.pop();persist();resetUI();actions()}
}
const font="'Noto Serif CJK SC','Songti SC','Source Han Serif SC','STSong','STZhongsong',serif",sans="'Noto Sans CJK SC','PingFang SC','Microsoft Yahei',sans-serif";
const bg='#f6f0db', sea='#b9d9d7', ink='#25443c', jade='#456951',blue='#245f72',ochre='#95502e',wine='#994528';
const tag=(s,x,y,fs=19,c=ink,b=600,halo=5,add='',spacing=0,face=font)=>'<text x="'+round(x)+'" y="'+round(y+fs*.35)+'" font-family="'+face+'" font-weight="'+b+'" font-size="'+fs+'" letter-spacing="'+spacing+'" text-anchor="middle" fill="'+c+'" stroke="'+bg+'" stroke-width="'+halo+'" stroke-linejoin="round" paint-order="stroke" '+add+'>'+esc(s)+'</text>';
const path=(d,c,w,f='none',e='')=>'<path d="'+d+'" fill="'+f+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" '+e+'/>';
const circle=(x,y,r,c,st='none',w=0,e='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+st+'" stroke-width="'+w+'" '+e+'/>';
function smooth(v,loop=false){
 const n=v.length;let d='M'+pt(v[0]);
 const at=i=>v[loop?(i+n)%n:clip(i,0,n-1)];
 for(let i=0;i<n-(loop?0:1);i++){
 const a=at(i-1),b=at(i),c=at(i+1),e=at(i+2);
 d+=' C'+pt(b.map((p,j)=>p+(c[j]-a[j])/6))+' '+pt(c.map((p,j)=>p-(e[j]-b[j])/6))+' '+pt(c)
 }return d+(loop?' Z':'')
}
function tform(x,y,angle,s){return '<g transform="translate('+x+' '+y+') rotate('+(angle||0)+')">'+s+'</g>'}
function peaks(v,o){
 // 山路与山脊共用山口节点，挪动节点时两侧的山形随之降低。
 const pass=o.v.includes('pass')?get('pass'):null;
 let s='',size=clip(o.w||30,9,68),t=o.tone==='red'?['#9e735b','#c6a38b','#ecdbc2']:['#718978','#abbba2','#d4dcc5'],count=0;
 for(let z=0;z<2;z++)for(let i=1;i<v.length;i++){
 const a=v[i-1],b=v[i],n=Math.min(120,Math.ceil(dist(a,b)/(size*.74)));
 for(let j=0;j<n;j++){
 const t1=(j+.3+z*.38)/n,k=++count;
 const x=round(a[0]+(b[0]-a[0])*t1),y=round(a[1]+(b[1]-a[1])*t1+z*13-4+4*Math.sin(k*8));
 const relief=pass?clip((dist([x,y],[pass.x,pass.y])-18)/46,0,1):1;
 if(relief<.22)continue;
 const sc=round(relief*size/35*(.76+.25*Math.cos(9*k)));
 s+='<g transform="translate('+x+' '+y+') scale('+sc+')" opacity="'+(z?'.96':'.57')+'"><path d="M-34 17L-20 5L-13 -5L-7 -9L0 -24L8 -12L14 -8L20 2L33 14L14 12L-8 19Z" fill="'+t[2]+'"/><path d="M0 -23L7 -11L15 -6L20 1L33 14L15 10L8 12L-1 3L3 -6L-4 -9Z" fill="'+t[1]+'"/><path d="M-11 -5L0 -24L10 -11L5 -11L7 -6L-1 -13L-7 -6L-6 -11Z" fill="#fff9e7"/><path d="M-32 16L-19 4L-12 -5L-7 -9L0 -24L8 -12L15 -7L21 3L32 13M-16 8L-5 -5M-6 4L0 -5M5 -6L13 6M12 -6L20 5" stroke="'+t[0]+'" fill="none" stroke-width="1.4"/></g>'
 }
 }return s
}
function baseMap(){
 let s='<defs><clipPath id="pageclip"><rect x="4" y="4" width="1912" height="1072" rx="3"/></clipPath><pattern id="seapat" width="72" height="38" patternUnits="userSpaceOnUse"><rect width="72" height="38" fill="'+sea+'"/><path d="M7 8q10-3 20 0t20 0M36 29q9-3 17 0t15 0" fill="none" stroke="#68999c" stroke-opacity=".26" stroke-width="1.2"/></pattern><pattern id="grain" width="21" height="29" patternUnits="userSpaceOnUse"><path d="M3 13h1M14 21h1M18 6h1" stroke="#ae996e" stroke-width="1.1" opacity=".24"/></pattern></defs><rect width="1920" height="1080" fill="'+bg+'"/><rect width="1920" height="1080" fill="url(#grain)"/>';
 for(let x=100;x<W;x+=100)s+=path('M'+x+' 12V1068','#dcd6bd',.7,'none','stroke-dasharray="2 6"');
 for(let y=100;y<H;y+=100)s+=path('M12 '+y+'H1908','#dcd6bd',.7,'none','stroke-dasharray="2 6"');
 return s
}
function frame(){
 let s='<g pointer-events="none"><rect x="8" y="8" width="1904" height="1064" stroke="#8b9074" stroke-width="2" fill="none"/><rect x="14" y="14" width="1892" height="1052" stroke="#8b9074" stroke-width=".8" fill="none"/>';
 s+='<g transform="translate(1428 21)">'+tag('猫猫游记',150,59,21,ochre,700,1,'',7)+tag('世界舆图',149,114,45,ink,700,2,'',5)+path('M48 153H253','#9a704e',1.4)+tag('方位示意　不计里程',150,178,17,'#556658',500,1)+'</g>';
 s+=tform(1816,164,0,tag('北',0,-42,20,ink,700,0)+path('M0 -21L-15 30L0 17L15 30Z',ink,1.8,bg)+path('M0 -21L0 17L-15 30Z',ink,1,ink)+circle(0,5,22,'none','#868768',1));
 s+='<g transform="translate(0 80)">'+path('M47 916H717','#a19b7c',1)+marker('city',61,950,false)+tag('州府',109,948,18,ink,600,1)+marker('town',173,950,false)+tag('城镇与地标',249,948,18,ink,600,1)+path('M329 950q14-12 38 0',blue,5)+tag('江河',405,948,18,ink,600,1)+path('M454 954l11-17 12 17M470 944l6-9 12 18',jade,1.6,'#c9d6bc')+tag('山脉',522,948,18,ink,600,1)+path('M579 950h40',ochre,3.5,'none','stroke-dasharray="7 6"')+tag('路线示意',676,948,18,ink,600,1)+'</g>';
 return s+'</g>'
}
function marker(k,x,y,selected,main=false){
 let s=selected?circle(x,y,15,'#f5dfaa','#a9542d',2):'';
 if(k==='city')s+=tform(x,y,0,'<rect x="-7" y="-7" width="14" height="14" rx="2" fill="'+bg+'" stroke="'+wine+'" stroke-width="2.5"/><rect x="-4" y="-4" width="8" height="8" rx="1" fill="'+wine+'"/>'+(main?'<circle r="12" fill="none" stroke="'+wine+'" stroke-width="1.6"/>':''));
 else s+=circle(x,y,5.2,ink,bg,2);return s
}
function drawShape(o,ui){
 const v=vertices(o),k=o.k,w=clip(o.w||5,1,70),d=smooth(v,closed(k)),on=ui&&o.id===sel;
 let s='';
 if(k==='sea')s+=path(d+' L1990 1180L1990 502Z','#66999c',2,'url(#seapat)');
 if(k==='island')s+=path(d,'#648f8c',2.3,bg);
 if(k==='lake')s+=path(d,'#689a9b',1.8,'url(#seapat)');
 if(k==='range')s+=peaks(v,o);
 if(k==='region')s+=path(d,ochre,2,'#e2a56238','stroke-dasharray="5 5"');
 if(k==='path')s+=path(d,ochre,w,'none','stroke-dasharray="7 6"');
 if(k==='river'){
  s+=path(d,'#548b91',w+1.5)+path(d,'#88b9bb',Math.max(1,w-1.8));
  for(const i of o.arrows||[]){if(!Number.isInteger(i)||!v[i+1])continue;
   const a=v[i],b=v[i+1],l=dist(a,b);if(l<25)continue;
   const c=v[i-1]||a,e=v[i+2]||b;
   let [x,y]=a.map((h,k)=>(h+b[k])/2+((b[k]-c[k])-(e[k]-h))/16);
   s+=tform(round(x),round(y),round(Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI),path('M-6 -4L5 0L-6 4','#306779',2.3));
  }
 }
 if(on)s+=path(d,'#ad603b',2,'none','stroke-dasharray="6 5"');
 if(ui)s+=path(d,'transparent',Math.max(15,w+6),'none','pointer-events="stroke" data-drag="curve"');
 return '<g data-id="'+o.id+'">'+s+'</g>'
}
function pending(a){return D.unplaced.filter(b=>b.reach===a.id)}
function sharedCaption(o,ui){
 const rows=pending(o);if(!rows.length)return '';
 const sc=clip(o.size||1,.5,2.5),half=rows.length===1?109:118,hot=ui&&o.id===sel,st=hot?wine:'#9b8b65',ref=get(o.anchor);
 let s='';
 if(ref&&!ref.v&&(!ui||!hide.has('water')))s+=path('M'+o.x+' '+o.y+' L'+ref.x+' '+ref.y,st,1.6,'none','stroke-dasharray="4 4" pointer-events="none"')+circle(ref.x,ref.y,3,'#f8f1dc',st,1);
 let body='<rect x="'+(-half)+'" y="-49" width="'+half*2+'" height="98" rx="7" fill="#faf5e3" stroke="'+st+'" stroke-width="1.5"/>';
 body+=tag(o.n,0,-32,17,blue,600,0,'',1.2)+path('M'+(-half+12)+' -15H'+(half-12),'#cbbd96',1.3);
 if(rows.length===2)body+=path('M0 -7V38','#cbbd96',1);
 rows.forEach((r,i)=>{
 const dx=rows.length===1?0:i?55:-55;
 body+=tag(r.p,dx,1,16.5,ochre,600,0)+tag(r.n,dx,26,21,ink,700,0);
 });
 return '<g data-id="'+o.id+'">'+s+'<g data-drag="point" transform="translate('+o.x+' '+o.y+') rotate('+(o.angle||0)+') scale('+sc+')">'+body+'</g></g>'
}
function label(o,ui){
 if(o.k==='reach')return sharedCaption(o,ui);
 if(o.k==='joint')return '';
 let s='',x=o.v?o.lx:o.x+(o.dx||0),y=o.v?o.ly:o.y+(o.dy||0),hot=ui&&o.id===sel;
 const c=hot?wine:ink,scale=clip(o.size||1,.5,2.5);
 let z='',dot=['town','city'].includes(o.k),water=['water','river','sea','lake'].includes(o.k);
 if(dot){
  if(Math.hypot(x-o.x,y-o.y)>90)s+=path('M'+o.x+' '+o.y+'L'+x+' '+y,'#8f8b69',1.4);
  s+='<g data-drag="point">'+marker(o.k,o.x,o.y,hot,o.id==='capital')+(ui?circle(o.x,o.y,13,'transparent'):'')+'</g>';
  if(o.tag)s+='<g data-drag="tag">'+tag(o.tag,o.x+(o.tx||0),o.y+(o.ty||0),16,blue,600,5)+'</g>';
  if(o.k==='city')z=tag(o.p,0,-15,18,ochre,600,5,'',2)+tag(o.n,0,10,24,c,700,6);
  else z=tag(o.n,0,0,18.5,c,600,5)
 }else if(o.n){
  if(o.k==='country')z=tag(o.n,0,0,o.id==='south'?56:42,hot?wine:'#476553',700,6,'',12);
  else z=tag(o.n,0,0,o.k==='land'?21:o.k==='range'?23:19,hot?wine:water?blue:jade,600,o.k==='lake'?0:5,'',o.k==='range'?5:1.6)
 }
 s+='<g data-drag="label" transform="translate('+x+' '+y+') rotate('+(o.angle||0)+') scale('+scale+')">'+z+'</g>';
 return '<g data-id="'+o.id+'">'+s+'</g>'
}
function nodes(o){
 let s='',v=vertices(o);
 for(let i=0;i<v.length-(closed(o.k)?0:1);i++){
 const a=v[i],b=v[(i+1)%v.length];
 if(dist(a,b)<26/view.z)continue;
 let x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;
 s+='<g data-mid="'+i+'" transform="translate('+x+' '+y+') scale('+units()+')" style="cursor:copy">'+circle(0,0,7,'#fff9ea','#87614f',1.4)+path('M-3.5 0H3.5M0 -3.5V3.5','#87614f',1.5,'none','pointer-events="none"')+'</g>'
 }
 v.forEach(([x,y],i)=>{let attr='data-drag="node" data-node="'+i+'"';
 s+='<g transform="translate('+x+' '+y+') scale('+units()+')" '+attr+'>'+circle(0,0,10,'transparent')+circle(0,0,i===focus?7.3:5.8,i===focus?wine:typeof o.v[i]==='string'?'#efc16c':'#fffdf7',ink,1.8)+'</g>'});
 return '<g data-id="'+o.id+'">'+s+'</g>'
}
function markup(ui){
 let s=baseMap()+'<g clip-path="url(#pageclip)">';
 const shown=D.items.filter(o=>!ui||!hide.has(group(o.k)));
 for(const k of ['sea','island','region','range','lake','river','path'])for(const o of shown)if(o.k===k)s+=drawShape(o,ui);
 for(const o of shown)s+=label(o,ui);
 if(ui&&get(sel)?.v&&mode==='edit')s+=nodes(get(sel));
 if(ui&&mode==='draw'&&toolPts.length){s+=path(smooth(toolPts),wine,3,'none','stroke-dasharray="4 4"');for(const a of toolPts)s+=circle(...a,5*units(),bg,wine,2*units())}
 return s+'</g>'+frame()
}
const units=()=>1/(S.getScreenCTM()?.a||1);
function size(){let r=S.clientWidth/Math.max(1,S.clientHeight),w=Math.max(W,r*H)/view.z,h=Math.max(H,W/r)/view.z;S.setAttribute('viewBox',[view.x-w/2,view.y-h/2,w,h].join(' '));$('scale').textContent=Math.round(view.z*100)+'%'}
function paint(){size();S.innerHTML=markup(true);actions()}
function lowerView(){
 hide.delete('city');hide.delete('water');resetUI();
 const pts=['capital','pillar','fish','bell','zhu','mouth'].map(get).filter(o=>o&&!o.v);
 if(!pts.length)return fit();
 const xs=pts.map(o=>o.x),ys=pts.map(o=>o.y);
 const left=Math.min(...xs)-72,right=Math.max(...xs)+87,top=Math.min(...ys)-89,bottom=Math.max(...ys)+161;
 const ratio=S.clientWidth/Math.max(1,S.clientHeight);
 view={x:(left+right)/2,y:(top+bottom)/2,z:clip(Math.min(Math.max(W,H*ratio)/(right-left),Math.max(H,W/ratio)/(bottom-top)),.65,8)};
 paint()
}
function swapPlaces(){
 const a=get('pillar'),b=get('fish');
 if(!a||!b)return;
 change(()=>{
  for(const k of ['x','y','dx','dy'])[a[k],b[k]]=[b[k],a[k]];
  const river=get('long');
  if(river?.v)river.v=river.v.map(n=>n===a.id?b.id:n===b.id?a.id:n);
 });
 detail(true)
}
function fit(){view={x:W/2,y:H/2,z:1};paint()}
function world(x,y){const p=new DOMPoint(x,y).matrixTransform(S.getScreenCTM().inverse());return [round(p.x),round(p.y)]}
function zoom(f,at=[view.x,view.y]){
 const z=clip(view.z*f,.65,10);
 view.x=clip(at[0]+(view.x-at[0])*view.z/z,0,W);
 view.y=clip(at[1]+(view.y-at[1])*view.z/z,0,H);view.z=z;paint()
}
const btn=(a,s,c='outlined')=>'<button data-act="'+a+'" class="'+c+'">'+s+'</button>';
const head=t=>'<div class="bar" style="margin:0"><h2>'+esc(t)+'</h2>'+btn('close','×','close right')+'</div>';
const inp=(k,title,val,type='text')=>'<label>'+title+'<input data-field="'+k+'" type="'+type+'" value="'+esc(val??'')+'" '+(type==='number'?'step="any"':'maxlength="80"')+'></label>';
const opt=(ks,defaultK)=>'<label>类别<select id="new-kind">'+ks.map(k=>'<option value="'+k+'" '+(k===defaultK?'selected':'')+'>'+K[k]+'</option>').join('')+'</select></label>';
function sync(){
 S.dataset.tool=mode;
 for(const a of ['edit','hand','place','draw','list'])$(a).classList.toggle('on',a==='list'?side==='list':mode===a&&side!=='list');
 $('msg').dataset.phone=mode==='edit'?'轻点地名修改 · 拖动可移动':mode==='draw'?'依次点图，点完成收笔':mode==='place'?'填写地名后点图放置':'拖动空白平移';
 $('msg').textContent=({edit:'拖动地点或河段节点 · 滚轮缩放 · 拖动空白平移',hand:'平移地图 · 滚轮或双指缩放',place:'点图落位 · Esc 取消',draw:'依次点图添加节点 · 点完成收笔'})[mode]
}
function panel(s){P.hidden=!s;P.innerHTML=s;P.scrollTop=0;sync();paint()}
function resetUI(m='edit'){sel=side='';mode=m;focus=-1;toolPts=[];offsetOnly=false;newData={};panel('')}
function select(id,idx=-1){
 if(!get(id))return;
 if(sel!==id)offsetOnly=false;
 sel=id;side='detail';focus=idx;mode='edit';detail()
}
function detail(stay=false){
 const o=get(sel);if(!o)return resetUI();
 const old=P.scrollTop;
 let s=head(K[o.k])+(o.v?'<p>拖圆点调形，点 ＋ 插入节点。金色节点与地标或其他线共用。</p>':o.k==='city'||o.k==='town'?'<p>拖地标或文字移动整组。按住 Shift 拖文字可单独排字。</p>':'<p>直接拖动文字调整位置。</p>');
 if(o.k==='reach')s+='<p class="read">两州的先后、岸别和州府城址未定。点选一座州府，再点地图试放。</p>'+pending(o).map(a=>'<button class="entry" data-ready="'+D.unplaced.indexOf(a)+'">'+esc(a.p)+' · '+esc(a.n)+'<small>放置</small></button>').join('');
 if(['pillar','fish'].includes(o.id)&&get('pillar')&&get('fish'))s+='<div class="bar">'+btn('swap','对调两州')+btn('lower','查看下游')+'</div>';
 if(o.k==='city')s+=inp('p','所属州',o.p);
 s+=inp('n',o.v?'图上文字（可留空）':'地名',o.n);
 if(o.tag)s+=inp('tag','汇口标注',o.tag);
 if(o.v&&['river','path','range'].includes(o.k))s+=inp('w',o.k==='range'?'山形大小':'线宽',o.w,'number');
 if(o.v){
   s+='<div class="bar"><small>'+o.v.length+' 个节点</small>';
   if(focus>=0){
     const id=o.v[focus];
     if(typeof id==='string')s+=btn('detach','解除联动');
     if(o.v.length>(closed(o.k)?3:2))s+=btn('rmnode','去掉此点');
   }
   s+='</div>';
   if(focus>=0){const a=o.v[focus],p=loc(a);
    if(typeof a==='string')s+='<p class="read">共用 · '+esc(get(a).n)+'</p>';
    else s+='<label>与已有地点联动<select id="snap"><option value="">选地标作为此节点</option>'+D.items.filter(a=>!a.v&&['town','city','joint'].includes(a.k)).map(a=>'<option value="'+a.id+'">'+esc(a.n)+'</option>').join('')+'</select></label>';
    s+='<div class="two">'+inp('nx','节点 X',p[0],'number')+inp('ny','节点 Y',p[1],'number')+'</div>'
   }
 }else{
   if(['city','town'].includes(o.k))s+='<label class="layer"><input type="checkbox" id="offset" '+(offsetOnly?'checked':'')+'>只拖文字，地标不动</label>';
   const ref=links(o.id);
   if(ref.length)s+='<small>联动　'+ref.map(a=>esc(a.n||K[a.k])).join('、')+'</small>';
   s+='<div class="two">'+inp('x','位置 X',o.x,'number')+inp('y','位置 Y',o.y,'number')+'</div>'
 }
 s+='<div class="two">'+inp('size','字号倍率',o.size||1,'number')+inp('angle','字向（度）',o.angle||0,'number')+'</div>';
 s+='<label>依据与备注<textarea data-field="note" rows="3" maxlength="2000">'+esc(o.note)+'</textarea></label>';
 s+='<div class="bar">'+btn('locate','放大定位')+btn('delete','移除','outlined danger right')+'</div>';
 panel(s);if(stay)P.scrollTop=old
}
const desc=o=>o.n||(o.k==='sea'?'东南海岸':o.k==='island'?'听汐州海岸':K[o.k]);
function list(){
 side='list';mode='edit';sel='';focus=-1;toolPts=[];
 panel(head('图层与查找')+'<div class="two">'+Object.entries(L).map(([id,k])=>'<label class="layer"><input type="checkbox" data-layer="'+id+'" '+(hide.has(id)?'':'checked')+'>'+k+'</label>').join('')+'</div><hr><input id="search" placeholder="查州名、城名、河名…" aria-label="查地名"><div id="result"></div>');
 results()
}
function results(){
 const term=$('search').value.trim(),f=o=>[o.n,o.p,desc(o),o.tag].join(' ').includes(term);
 let s='';
 const free=D.unplaced.filter(f);
 if(free.length)s+='<p>'+esc(get(free[0].reach)?.n||'已定名')+' · 城址待定</p>'+free.map(o=>'<button class="entry" data-ready="'+D.unplaced.indexOf(o)+'">'+esc(o.p)+' · '+esc(o.n)+'<small>放置</small></button>').join('')+'<hr>';
 const choices=D.items.filter(f).filter(o=>o.k!=='joint'&&(o.k!=='reach'||pending(o).length)).sort((x,y)=>Object.keys(K).indexOf(x.k)-Object.keys(K).indexOf(y.k));
 s+=choices.map(o=>'<button class="entry" data-pick="'+o.id+'"><span>'+esc(o.p?o.p+' · ':'')+esc(desc(o))+'</span><small>'+K[o.k]+'</small></button>').join('');
 $('result').innerHTML=s||'<p>未找到这处地名</p>'
}
function startTool(draw=false,ready=-1){
 mode=draw?'draw':'place';sel='';side='new';toolPts=[];focus=-1;
 const row=D.unplaced[ready];newData={n:row?.n||'',p:row?.p||'',ready,k:draw?'river':row?'city':'town'};
 panel(head(draw?'绘制地形':'新增地点')+opt(draw?['river','range','lake','island','path','region']:['town','city','country','land','water'],newData.k)+
 '<div id="parent" '+(row?'':'hidden')+'>'+inp('p','所属州',newData.p)+'</div>'+inp('n',draw?'图上文字（可留空）':'地名',newData.n)+
 (draw?'<p>依次点击图面，完成后可移动每个点。选节点可与地标联动。</p><div class="bar">'+btn('back','退一点')+btn('finish','完成','primary')+'</div><p id="count"></p>':'<p>填好名称，点击图面落位。可在图上继续拖动调整。</p>')+btn('close','取消'));
 if(draw)drawUpdate()
}
function drawUpdate(){$('count').textContent='已画 '+toolPts.length+' 个点';paint()}
function addPoint(x,y){
 const {k,n,p,ready}=newData;if(!n.trim())return notice('先输入地名');
 const o={id:idgen(),k,n:n.trim(),x,y,dx:0,dy:k==='town'?-22:k==='city'?-45:0};
 if(k==='city')o.p=p.trim();
 const row=D.unplaced[ready],placing=row&&k==='city'&&o.p===row.p&&o.n===row.n;
 if(placing){
  const reach=get(row.reach);
  if(reach?.k==='reach'){
   o.note=reach.n+'。图中点位可调整。';
   // 在合注下方试放一城时，给尚未放置的州名留出点击空间。
   const size=reach.size||1;
   if(pending(reach).length>1&&Math.abs(x-reach.x)<110*size+40&&Math.abs(y+o.dy-reach.y)<50*size+30)o.dy=47;
  }
 }
 hide.delete(group(k));change(()=>{D.items.push(o);if(placing)D.unplaced.splice(ready,1)});select(o.id)
}
function finish(){
 const {k,n}=newData,min=closed(k)?3:2;
 if(toolPts.length<min)return notice('至少放置 '+min+' 个点');
 const v=toolPts,mid=v[Math.floor(v.length/2)];
 const o={id:idgen(),k,n:n.trim(),v,w:k==='range'?32:k==='path'?3:6,lx:mid[0],ly:mid[1]-24};
 if(closed(k)){o.lx=round(v.reduce((a,b)=>a+b[0],0)/v.length);o.ly=round(v.reduce((a,b)=>a+b[1],0)/v.length)}
 hide.delete(group(k));change(()=>D.items.push(o));toolPts=[];select(o.id)
}
P.addEventListener('input',e=>{
 if(e.target.id==='search')return results();
 let k=e.target.dataset.field;if(side==='new'&&k)newData[k]=e.target.value
});
P.addEventListener('change',e=>{
 const t=e.target,o=get(sel),key=t.dataset.field;
 if(t.dataset.layer){if(t.checked)hide.delete(t.dataset.layer);else hide.add(t.dataset.layer);paint();return}
 if(t.id==='offset'){offsetOnly=t.checked;return}
 if(t.id==='new-kind'){newData.k=t.value;$('parent').hidden=t.value!=='city';return}
 if(!o)return;
 if(t.id==='snap'&&t.value){change(()=>o.v[focus]=t.value);return detail(true)}
 if(!key)return;
 let v=t.type==='number'?Number(t.value):t.value.trim();
 if(typeof v==='number'){const range=({w:[1,65],size:[.5,2.5],angle:[-180,180],x:[0,W],nx:[0,W],y:[0,H],ny:[0,H]})[key];v=clip(v,...range);t.value=v}
 if(key==='n'&&!o.v&&!v){t.value=o.n;return}
 change(()=>{if(key==='nx'||key==='ny')moveNode(o,focus,key==='nx'?[v,loc(o.v[focus])[1]]:[loc(o.v[focus])[0],v]);else o[key]=v})
});
function moveNode(o,i,xy){const a=o.v[i];if(typeof a==='string'){const p=get(a);p.x=xy[0];p.y=xy[1]}else o.v[i]=xy}
function recenter(o){let p=o.v?vertices(o):[[o.x,o.y]],xs=p.map(a=>a[0]),ys=p.map(a=>a[1]),l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys);
 view={x:(l+r)/2,y:(t+b)/2,z:Math.min(2.3,W/(r-l+170),H/(b-t+135))};paint()}
function insertVertex(o,i){
 const a=loc(o.v[i]),b=loc(o.v[(i+1)%o.v.length]);focus=i+1;
 change(()=>{o.v.splice(i+1,0,[round((a[0]+b[0])/2),round((a[1]+b[1])/2)]);if(o.arrows)o.arrows=o.arrows.map(j=>j>i?j+1:j)});detail(true)
}
function removeVertex(o,i){
 if(o.v.length<=(closed(o.k)?3:2))return;
 change(()=>{o.v.splice(i,1);if(o.arrows)o.arrows=o.arrows.filter(a=>a!==i).map(a=>a>i?a-1:a).filter(a=>a<o.v.length-1)});focus=-1;detail(true)
}
function removeItem(o){
 if(!confirm('移除「'+desc(o)+'」？可撤销。'))return;
 change(()=>{for(const line of links(o.id))line.v=line.v.map(a=>a===o.id?[o.x,o.y]:a);D.items=D.items.filter(t=>t!==o)});
 resetUI()
}
const pointers=new Map();
let pinch=null;
function freezeTouch(){
 const [a,b]=[...pointers.values()];return {d:Math.max(1,dist(a,b)),x:(a[0]+b[0])/2,y:(a[1]+b[1])/2}
}
S.addEventListener('pointerdown',e=>{
 if(e.button!==0&&e.button!==1)return;
 S.focus({preventScroll:true});
 S.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);
 if(pointers.size===2){if(drag?.changed){D=drag.orig;paint()}drag=null;pinch=freezeTouch();return}
 if(pointers.size>2)return;
 const a=e.target.closest('[data-id]'),hit=e.target.closest('[data-drag]'),o=get(a?.dataset.id),mid=e.target.closest('[data-mid]');
 const [x,y]=world(e.clientX,e.clientY);
 let type='pan',i=+(hit?.dataset.node??-1),target=null;
 if(mode==='edit'&&o&&e.button===0&&!e.altKey){
   type=mid?'insert':hit?.dataset.drag||'curve';
   if(mid)i=Number(mid.dataset.mid);
   if(type==='node')target=loc(o.v[i]);
   else if(type==='tag')target=[o.tx||0,o.ty||0];
   else if(type==='label'&&o.v)target=[o.lx,o.ly];
   else if(type==='label'&&(e.shiftKey||offsetOnly&&o.id===sel)&&['town','city'].includes(o.k)){target=[o.dx||0,o.dy||0];type='offset'}
   else if(type==='point'||type==='label'){type='point';target=[o.x,o.y]}
 }
 drag={x,y,cx:e.clientX,cy:e.clientY,type,i,id:o?.id,v:{...view},t:target,orig:target?copy(D):null}
});
S.addEventListener('pointermove',e=>{
 if(!pointers.has(e.pointerId))return;
 pointers.set(e.pointerId,[e.clientX,e.clientY]);
 if(pinch&&pointers.size>=2){
  const next=freezeTouch();view.x-=(next.x-pinch.x)*units();view.y-=(next.y-pinch.y)*units();zoom(next.d/pinch.d,world(next.x,next.y));pinch=next;return
 }
 if(!drag)return;
 const a=drag,dx=e.clientX-a.cx,dy=e.clientY-a.cy;
 if(Math.hypot(dx,dy)<3&&!a.moved)return;
 a.moved=true;
 if(a.type==='pan'){
 view.x=clip(a.v.x-dx*units(),0,W);view.y=clip(a.v.y-dy*units(),0,H);size();return
 }
 if(!a.t)return;
 const o=get(a.id);if(!o)return;
 let x=round(a.t[0]+dx*units()),y=round(a.t[1]+dy*units());a.changed=true;
 if(!['tag','offset'].includes(a.type)){x=clip(x,0,W);y=clip(y,0,H)}
 if(a.type==='node')moveNode(o,a.i,[x,y]);
 if(a.type==='point'){o.x=x;o.y=y}
 if(a.type==='label'){o.lx=x;o.ly=y}
 if(a.type==='offset'){o.dx=clip(x,-W,W);o.dy=clip(y,-H,H)}
 if(a.type==='tag'){o.tx=clip(x,-W,W);o.ty=clip(y,-H,H)}
 paint()
});
function end(e){
 if(!pointers.has(e.pointerId))return;
 pointers.delete(e.pointerId);if(pointers.size<2)pinch=null;
 const d=drag;drag=null;if(!d)return;
 if(e.type==='pointercancel'){if(d.changed){D=d.orig;paint()}return}
 if(d.type==='pan'){
   if(d.moved||e.button!==0)return;
   if(mode==='edit')resetUI();
   else if(mode==='draw'||mode==='place'){
    if(d.x<0||d.y<0||d.x>W||d.y>H)return notice('请点在图框里');
    if(mode==='place')addPoint(d.x,d.y);else{toolPts.push([d.x,d.y]);drawUpdate()}
   }return
 }
 if(d.type==='insert'){insertVertex(get(d.id),d.i);return}
 if(d.changed)record(d.orig);
 if(d.changed&&sel!==d.id&&P.hidden){sel=d.id;focus=d.i;paint();return}
 if(sel===d.id&&side==='detail'){focus=d.i;detail(true)}else select(d.id,d.i)
}
S.addEventListener('pointerup',end);S.addEventListener('pointercancel',end);
S.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-clip(e.deltaY,-200,200)*.0018),world(e.clientX,e.clientY))},{passive:false});
function dialog(title,text){M.innerHTML=head(title).replace('data-act="close"','data-act="dismiss"')+text;if(!M.open)M.showModal()}
function downloads(){dialog('保存与导出',
 '<p>电脑和手机都可以用浏览器打开。要在别处接着改，优先保存可编辑副本。</p>'+
 '<button class="entry" data-act="html"><b>可编辑副本 · HTML</b><small>带工具和全部地名</small></button>'+
 '<button class="entry" data-act="json">地图数据 · JSON<small>存档，日后导入</small></button>'+
 '<button class="entry" data-act="svg">矢量图 · SVG<small>全部图层</small></button>'+
 '<button class="entry" data-act="png">高清图 · PNG<small>3840 × 2160</small></button>'+
 '<p>本机暂存依赖浏览器。换设备或清除浏览数据前请保存副本。导出时会收起编辑标记并显示全部图层。</p>')}
function cleanSVG(){return '<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">'+markup(false).replace(/ data-(id|drag)="[^"]*"/g,'')+'</svg>'}
function dl(kind,body,mime){
 const b=body instanceof Blob?body:new Blob([body],{type:mime}),a=document.createElement('a');a.href=URL.createObjectURL(b);
 a.download='猫猫游记·世界舆图-v6_'+new Date().toISOString().slice(0,10)+'.'+kind;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)
}
function htmlCopy(){
 const c=document.documentElement.cloneNode(true);
 for(const id of ['world','modal','panel','toast','quick'])c.querySelector('#'+id).replaceChildren();
 c.querySelector('#modal').removeAttribute('open');c.querySelector('#panel').hidden=true;c.querySelector('#toast').hidden=true;
 c.querySelector('#seed').textContent=JSON.stringify({...D,uid:idgen()},null,2).replace(/</g,'\\u003c');
 return '<!DOCTYPE html>\n'+c.outerHTML
}
async function save(a){
 M.close();
 if(a==='html')return dl(a,htmlCopy(),'text/html;charset=utf-8');
 if(a==='json')return dl(a,JSON.stringify(D,null,2),'application/json');
 const svg=cleanSVG();if(a==='svg')return dl(a,svg,'image/svg+xml;charset=utf-8');
 let url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));
 try{const img=new Image();img.src=url;await img.decode();
 let c=document.createElement('canvas');c.width=W*2;c.height=H*2;c.getContext('2d').drawImage(img,0,0,W*2,H*2);c.toBlob(b=>b?dl(a,b):notice('请改用 SVG 格式'))}
 catch{notice('请改用 SVG 格式')}finally{URL.revokeObjectURL(url)}
}
$('file').addEventListener('change',async()=>{
 const f=$('file').files[0];if(!f)return;
 try{
 if(f.size>6000000)throw Error('文件过大');
 const txt=await f.text(),s=txt.trim().startsWith('<')?txt.match(/<script id="seed" type="application\/json">([\s\S]*?)<\/script>/)?.[1]:txt;
 const d=check(JSON.parse(s));
 if(!confirm('载入这份地图？可用撤销返回当前版本。'))return;
 change(()=>D=d);hide.clear();resetUI();fit();notice('地图已载入')
 }catch{notice('无法读取。请选择从本图保存的 JSON 或 HTML 副本。')}finally{$('file').value=''}
});
function help(){
 dialog('图上怎么改', '<p>选取模式下拖地点，州名和州府一起动。点地名可改字，点河流、山脉或海岸可调节点。先点一次线，金色的点会带动相接的河或城。</p><p>空处拖动平移，滚轮或双指缩放。用「图层与查找」定位小地名。Shift 拖地名只挪字，触屏可在编辑栏里勾选。Esc 退出当前操作，Ctrl / ⌘ + Z 撤销。</p><p>图据《猫猫游记》世界书、三国速写与地理方位表，已据作者修订北地与长须江下游。岸线、山势和距离作示意。只画江河已知流经段，箭头指下游，无箭头处不定流向。</p><p>南国十九州，十八州有名。抱柱州和馋州都在蝉州以东，长须江下游。两州的先后、岸别与州府城址未定。图上两城暂放在江线上。点「下游」可看整段，选中任一城可对调两州。雁国在离离原西北，九命碑往北只指白草原方向。整条长雪山脉都在离离原以北。再往北是猫冬州，州府猫冬城地处高纬度。虚线表示经山口前往猫冬城的路线，位置可以调整。寒爪江从长雪山脉向北流出，白岭河向北汇入。江口北岸沿用珠山港，潮尾城与港口的相对位置尚待厘清。</p><p>雾月渡经枕窗城、花狸渡到两江城，六猫程。两江城再经迟城、迎风城到衔蝉城，又六猫程。</p>'+btn('reset','还原打开时的底图','outlined danger'))
}
document.addEventListener('click',e=>{
 const jump=e.target.closest('[data-jump]');
 if(jump){
 const obj=get(jump.dataset.jump);hide.delete('city');resetUI();view={x:obj.x,y:obj.y,z:Math.max(2.7,1050/S.clientWidth)};sel=obj.id;paint();return
 }
 const a=e.target.closest('[data-act]')?.dataset.act,r=e.target.closest('[data-ready]'),p=e.target.closest('[data-pick]');
 if(r)return startTool(false,+r.dataset.ready);
 if(p){const o=get(p.dataset.pick);hide.delete(group(o.k));select(o.id);recenter(o);return}
 if(!a)return;
 const o=get(sel);
 switch(a){
 case 'edit':case 'close':resetUI();break;
 case 'hand':resetUI('hand');break;
 case 'place':startTool();break;
 case 'draw':startTool(true);break;
 case 'list':side==='list'?resetUI():list();break;
 case 'locate':recenter(o);break;
 case 'finish':finish();break;
 case 'back':toolPts.pop();drawUpdate();break;
 case 'detach':change(()=>o.v[focus]=loc(o.v[focus]));detail(true);break;
 case 'rmnode':removeVertex(o,focus);break;
 case 'delete':removeItem(o);break;
 case 'undo':restore();break;
 case 'redo':restore(true);break;
 case 'fit':fit();break;
 case 'lower':lowerView();break;
 case 'passView':{
   const places=['pass','cat','stone','hs','gate','wc','ruin','prairie'].map(get).filter(o=>o&&!o.v);
   if(!places.length){fit();break}
   hide.clear();resetUI();
   const xs=places.map(o=>o.x),ys=places.map(o=>o.y);
   const left=Math.min(...xs)-121,right=Math.max(...xs)+205;
   const top=Math.min(...ys)-70,bottom=Math.max(...ys)+64;
   const ratio=S.clientWidth/Math.max(1,S.clientHeight);
   view={x:(left+right)/2,y:(top+bottom)/2,z:clip(Math.min(Math.max(W,H*ratio)/(right-left),Math.max(H,W/ratio)/(bottom-top)),.65,8)};
   paint();break
 }
 case 'swap':swapPlaces();break;
 case 'minus':zoom(.8);break;
 case 'plus':zoom(1.25);break;
 case 'help':help();break;
 case 'import':$('file').click();break;
 case 'dismiss':M.close();break;
 case 'save':downloads();break;
 case 'svg':case 'json':case 'html':case 'png':save(a);break;
 case 'reset':if(confirm('还原这份文件的初始地图？当前改动可撤销。')){M.close();change(()=>D=copy(base));hide.clear();resetUI();fit()}break;
 }
});
document.addEventListener('keydown',e=>{
 if(M.open||drag||['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))return;
 if(e.metaKey||e.ctrlKey){
 let k=e.key.toLowerCase();
 if(['s','z','y'].includes(k)){e.preventDefault();if(k==='s')downloads();else restore(k==='y'||e.shiftKey)}return
 }
 if(e.key==='Escape')resetUI();
 if(e.key==='Enter'&&mode==='draw'&&e.target===S)finish();
 if(e.key==='Delete'&&sel){const o=get(sel);if(focus>=0&&o.v)removeVertex(o,focus);else removeItem(o)}
});
new ResizeObserver(()=>paint()).observe(S);
sync();paint();if(JSON.stringify(D)!==JSON.stringify(base))$('storage').textContent='已恢复本机暂存';
