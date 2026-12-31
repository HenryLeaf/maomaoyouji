() => {
  // 从底图取离离原与山口，去掉西侧和南侧只入画一小段的山河。
  const outside = new Set(['long', 'join', 'ear', 'tie', 'north', 'iron', 'south', 'qing', 'plain', 'snow']);
  D.items = D.items.filter(o => !outside.has(o.id));
  const inset = cleanSVG().replace(
    'width="1920" height="1080" viewBox="0 0 1920 1080"',
    'width="1398" height="582" viewBox="346 16 932 388"'
  );
  const border = '<rect x="351" y="21" width="922" height="378" stroke="#8b9074" stroke-width="1.2" fill="none"/>' +
    '<rect x="355" y="25" width="914" height="370" stroke="#8b9074" stroke-width=".6" fill="none"/>';
  const title = tag('猫猫游记',1080,279,13,ochre,700,1,'',4) +
    tag('北地山口',1080,310,26,ink,700,2,'',3) +
    path('M1002 332H1158','#9a704e',.8) +
    tag('长雪山脉至猫冬城',1080,350,13,jade,500,1,'',2);
  const compass = tform(1211,88,0,'<g transform="scale(.7)">' +
    tag('北',0,-42,20,ink,700,0) +
    path('M0 -21L-15 30L0 17L15 30Z',ink,1.8,bg) +
    path('M0 -21L0 17L-15 30Z',ink,1,ink) +
    circle(0,5,22,'none','#868768',1) + '</g>');
  document.body.innerHTML = inset.replace('</svg>', border + title + compass + '</svg>');
  document.body.style.margin = '0';
}
