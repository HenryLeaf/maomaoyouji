// SI, +Y 向上。静水、均匀装载、小吃水区间内取常方形系数。
export function flotation(hull,load,depth,rho=1000){
 const {length,width,depth:height,draft:limit,tare,payload,block}=hull
 if(![length,width,height,limit,tare,payload,block,rho,depth].every(x=>Number.isFinite(x)&&x>0)||block>1||!(load>=0&&load<=payload&&Number.isFinite(load)))throw Error('船型、载荷或水深无效')
 const mass=tare+load,volume=mass/rho,draft=volume/(length*width*block)
 if(draft>limit||draft>=height||draft>=depth)throw Error('超过吃水线或搁浅')
 return {mass,volume,draft,freeboard:height-draft,clearance:depth-draft,offset:limit-draft}
}
export function support([w,d,top],[x,z,radius,bottom]){
 if(![w,d,top,x,z,radius,bottom].every(Number.isFinite)||radius<=0||Math.abs(x)+radius>w/2||Math.abs(z)+radius>d/2||Math.abs(top-bottom)>1e-5)throw Error('器物离面或越界')
}
export function berthDepth(height,{x,z},hull){
 let depth=Infinity
 for(let i=-4;i<=4;i++)for(let j=-10;j<=10;j++)depth=Math.min(depth,-height(x+i*hull.width/8,z+j*hull.length/20))
 return depth
}
