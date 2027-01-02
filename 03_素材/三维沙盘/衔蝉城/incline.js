import * as T from 'three'
import {metrics,body} from '../共同营造/世界.js'
const m=metrics.衔蝉城,pi=Math.PI
// x along the track, y up, z downhill across the street. All machinery in metres.
export const sections=[[-52,-18,74.68,18,27],[-43,-19,118.68,37,43]]
import {makeIncline} from '../共同营造/资产库/山轨.mjs'
export const {alignment,buildIncline}=makeIncline(T,body,m,pi)
