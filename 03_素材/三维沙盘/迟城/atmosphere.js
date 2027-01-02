import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {V,scene,C,lamp} from './parts.js'
import {grassMaterial} from './land.js'
import {makeAtmosphere} from '../共同营造/资产库/四季水光.mjs'
export const {lighting,reflect,develop}=makeAtmosphere(T,Reflector,V,scene,C,lamp,grassMaterial)
