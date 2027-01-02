import * as T from 'three'

// Noise follows the stone instead of the camera. A wet top face reflects a
// narrow strip of sky; dry patches, chipped edges and vertical faces stay dull.
import {makeLight} from '../../../../../共同营造/资产库/山谷天光.mjs'
export const {wetStone,valleyLight}=makeLight(T)
