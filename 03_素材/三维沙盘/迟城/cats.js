import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {residents} from '../共同营造/猫.js'
export const {catModel,contact,touchCat,watch}=residents(T,mergeGeometries)
