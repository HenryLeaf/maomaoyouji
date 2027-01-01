import {afloat} from './river.js'

// 河头中间一间。坐标沿中间木道向江为正，两边的横木只承船。
// 天色、冰况由整座城共享，经过别的街口不会重新抽取一只猫。
export const rests={
 'rack-winter':[0,.132,2.49,.22,'sit'],
 'rack-ice':[0,.132,3.37,-.08,'loaf'],
 'rack-spring':[0,.132,1.68,1.36,'sit'],
 'rack-shade':[0,.132,-.54,-.24,'loaf'],
 'rack-bed':[0,.132,-1.57,0,'sleep'],
}
export function restingAt(season,light){
 if(light===2)return 'rack-bed'
 if(afloat(season))return season===2&&light===0?'rack-shade':'rack-spring'
 return season===3?'rack-ice':'rack-winter'
}
