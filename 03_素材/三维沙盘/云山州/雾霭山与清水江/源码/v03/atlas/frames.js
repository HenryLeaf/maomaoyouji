// Atlas metres: east, height, north for both eye and target, then vertical FOV.
// These are visual matches on the trial terrain, not surveyed camera poses.
export const frames=[
 {site:'steps',name:'石阶望山',place:'青石坡街',mountain:true,fog:.000135,shot:[.76,1.94,5.01,1.38,7.94,31,66]},
 {site:'terrace',name:'凭栏看镇',place:'回水湾',mountain:true,fog:.00018,shot:[-3.17,3.99,5.46,3.08,5.49,31,58]},
 {site:'slip',name:'水巷晨光',place:'雾月渡',fog:.024,shot:[2.23,2.07,-4.82,.34,2.35,20,44]},
 {site:'pier',name:'月下候船',place:'雾月渡',night:true,fog:.005,shot:[-2.19,1.09,-.43,-1.66,1.22,-5.08,58]},
 {site:'berth',name:'湾边系舟',place:'回水湾',fog:.015,shot:[-3.88,1.85,1.36,-2.39,2.74,30,52]},
 {site:'lane',name:'灯下长街',place:'青石坡街',fog:.035,shot:[-1.04,11.82,47.82,-1,14.86,65,55]},
 {site:'market',name:'鱼市开摊',place:'鱼市',fog:.102,shot:[11.04,8.91,32.28,13.04,8.53,31.90,47]},
 {site:'boat',name:'鱼灯引渡',place:'雾月渡',night:true,fog:.007,shot:[-2.67,1.07,-.42,-1.56,1.21,-4.85,53]}
]
export const frameFar=(frame,dark)=>(frame.mountain||dark)?9500:650
export const number=i=>String(i+1).padStart(2,'0')
