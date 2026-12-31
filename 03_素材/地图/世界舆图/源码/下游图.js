() => {
  // 固定取景，隐去只露出半个标记的汤口城。
  D.items = D.items.filter(o => o.id !== 'soup');
  const inset = cleanSVG().replace(
    'width="1920" height="1080" viewBox="0 0 1920 1080"',
    'width="1104" height="654" viewBox="1136 464 736 436"'
  );
  const border = '<rect x="1141" y="469" width="726" height="426" stroke="#8b9074" stroke-width="1.2" fill="none"/>' +
    '<rect x="1145" y="473" width="718" height="418" stroke="#8b9074" stroke-width=".6" fill="none"/>';
  const title = tag('猫猫游记',1696,503,13,ochre,700,1,'',4) +
    tag('长须江下游',1696,534,26,ink,700,2,'',3) +
    path('M1618 556H1774','#9a704e',.8) +
    tag('衔蝉城至江口',1696,574,13,jade,500,1,'',2);
  const compass = tform(1821,524,0,'<g transform="scale(.64)">' +
    tag('北',0,-42,20,ink,700,0) +
    path('M0 -21L-15 30L0 17L15 30Z',ink,1.8,bg) +
    path('M0 -21L0 17L-15 30Z',ink,1,ink) +
    circle(0,5,22,'none','#868768',1) + '</g>');
  document.body.innerHTML = inset.replace('</svg>', border + title + compass + '</svg>');
  document.body.style.margin = '0';
}
