import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {mount} from '../共同营造/引擎/江洲.js'
import config from './地方.json'
mount(T,OrbitControls,mergeGeometries,'芦苇镇',config)
