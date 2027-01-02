import * as T from 'three'
import {random} from './map.js'
export const {PI,sin,cos,hypot,abs,max,min}=Math
export const rand=random(4791),pick=a=>a[Math.floor(rand()*a.length)]
export const timber=0x75442c,oak=0xb37644,tile=0x34525c,white=0xfff1cc,stone=0xaaa999
import {makeCraft} from '../共同营造/资产库/木作.mjs'
export const {workshop}=makeCraft(T,PI,sin,cos,hypot,abs,max,min,rand,pick,timber,oak,tile,white,stone)
