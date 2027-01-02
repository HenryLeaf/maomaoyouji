export function makeLand(T,ground,PI,sin,cos,veteran,seasonal,C,rnd,rand,pick,beam,shadow,put){
function elm(x,z,h,hero=false,y=ground(x,z)){
 const bark=0x523b2c,key=rnd(),dir=rand(0,PI*2)
 const a=[x,y-.09,z],b=[x+.042*h*cos(dir),y+h*.215,z+.042*h*sin(dir)],c=[x-.019*h,y+.407*h,z+.024*h]
 if(hero)veteran(x,z,h,y)
 beam(a,b,h*.033,bark,h*.031,hero?'stock':true)
 beam(b,c,h*.029,0x614636,h*.026,hero?'crook':true)
 put('pebble',...b,h*.029,h*.031,h*.027,bark,dir)
 shadow(x,y,z,2.2,2)
 for(let i=0;i<7;i++){
  let u=i*2.4
  beam([x,y+.31,z],[x+.56*cos(u),y-.04,z+.56*sin(u)],h*.0087,0x574037,.048,true)
 }
 const branches=hero?9:7
 for(let i=0;i<branches;i++){
  const u=dir+i*2.4,r=h*rand(.253,.482),dx=cos(u),dz=sin(u)
  const mid=[x+dx*r*.55,y+h*rand(.37,.57),z+dz*r*.55]
  const end=[x+dx*r,y+h*(.54+.246*i/branches+rand(-.08,.1)),z+dz*r]
  beam(i%3===0?b:c,mid,h*.013,bark,h*.013,hero?'crook':true)
  beam(mid,end,h*.008,0x76523a,h*.008,hero?'crook':true)
  for(let j=0;j<(hero?4:2);j++){
   const q=u+j*2.4,xx=end[0]+h*.124*sin(q),zz=end[2]+h*.124*cos(q),yy=end[1]+h*rand(-.015,.138)
   beam(j===0?mid:end,[xx,yy,zz],h*.0049,bark,h*.0048,true)
   const s=h*rand(.13,.205),k=T.MathUtils.clamp(key+rand(-.055,.055),.001,.999),v=rand(.74,1.27),bud=rnd(),twig=[xx,yy,zz]
   seasonal(1,()=>{
    put(hero?'topiary':'crown',xx,yy,zz,s*.665,s*.478,s*.631,C(0).setRGB(v*.88,k,bud),q,.2,.35)
    for(let l=0;l<(hero?8:4);l++){
     const a=q+2.4*l
     put('leaf',xx+s*.7*cos(a),yy+rand(-.55,.75)*s,zz+s*.7*sin(a),s*1.78,s*1.68,1,C(0).setRGB(v,k,bud),a+1.57,rand(-1.9,-.42),a*.34,twig)
    }
   })
   if(hero||j===0){
    seasonal(5,()=>{
     for(let l=0;l<2;l++)
      beam([xx,yy,zz],[xx+.49*s*sin(q+l*2),yy+.45*s,zz+.52*s*cos(q+l*2)],.009,bark,.007,true)
    })
   }
  }
 }
}
function leaves(x,y,z,n,r){
 seasonal(4,()=>{for(let i=0;i<n;i++){
  const a=rnd()*PI*2,d=r*Math.sqrt(rnd()),xx=x+d*sin(a),zz=z+d*cos(a)
  put('pebble',xx,(y??ground(xx,zz))+.006,zz,rand(.016,.03),.004,rand(.023,.05),pick([0xc16c2c,0xd59836,0xf3bb46,0x9f5221,0xbb8a34]),rnd()*PI)
 }})
}

return {elm,leaves}
}
