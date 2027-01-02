import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Fine guard hairs grow from a closed surface. A baked normal at the root
// keeps the tips in the same light as the cheek, including when seen edge-on.
import {makeFinishes} from '../共同营造/资产库/绒毛与头脸.mjs'
export const {coat,surface,headFrame}=makeFinishes(T,mergeGeometries)
