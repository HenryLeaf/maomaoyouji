// 纹理锁在木料、旧石与灰墙本身的坐标上。远处自动滤去细纹。
import * as T from 'three'
import {makeWeathering} from '../共同营造/资产库/旧化.mjs'
export const {weather}=makeWeathering(T)
