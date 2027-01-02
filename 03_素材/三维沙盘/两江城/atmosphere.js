import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {scene,world,river,winter,summer,feast,illumination,lanterns} from './model.js'
import {waters} from './map.js'
import {boatNearby} from './fleet.js'
import {makeAtmosphere} from '../共同营造/资产库/江月与灯火.mjs'
export const {poolsOfLight,lightLanterns,setLight,frameLight}=makeAtmosphere(T,Reflector,scene,world,river,winter,summer,feast,illumination,lanterns,waters,boatNearby)
