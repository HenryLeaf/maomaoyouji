export function hullData(T,kind,vessels,deck,wood,dark){
  const {length,width,draft}=vessels[kind],top=deck(kind)
  const p=[],c=[],idx=[],n=16
  for(let j=0;j<=n;j++){
    const t=2*j/n-1,z=t*length/2,w=width/2*(1-.95*t**4)
    const entry=kind==='ferry'&&Math.abs(t)<.26
    const rail=entry?top:top+.05+.18*t**6,lip=entry?top:top+.012+.18*t**6
    const section=[[-w*.68,-draft],[-w,rail],[-w*.91,rail],[-w*.91,lip],[-w*.89,top],
      [w*.89,top],[w*.91,lip],[w*.91,rail],[w,rail],[w*.68,-draft]]
    const count=section.length
    section.forEach(([x,y],k)=>{
      p.push(x,y,z)
      new T.Color([dark,wood,0xedab63,wood,0xc47b46,0xc47b46,wood,0xedab63,wood,dark][k])
        .multiplyScalar(j%2?.95:1).toArray(c,c.length)
      const b=j*count+k,d=j*count+(k+1)%count
      if(j)idx.push(b-count,d-count,b,d-count,d,b)
    })
    if(j===0||j===n)for(let k=2;k<count;k++)idx.push(j*count,j*count+k-1,j*count+k)
  }
  return {p,idx,c}
}
