import * as T from 'three'
// 从花狸渡的离线积云与水面出发，改为按天候资产取色，加入山城的局地雨和雨影。
import {random,ground} from './land.js'
import {shelters} from './craft.js'
import skies from './资产/天候.json'
import {windowWeather} from '../共同营造/资产库/山窗晴雨.mjs'
export const weather=windowWeather(T,random,ground,shelters,skies)
