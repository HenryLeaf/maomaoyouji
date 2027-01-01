import {createFlight as flight} from '../共同营造/行路.js'
import {metrics} from '../共同营造/世界.js'
export {bindFlight,flightKeys} from '../共同营造/行路.js'
export const createFlight=(camera,orbit,floor,bounds)=>flight(camera,orbit,floor,bounds,metrics.猫冬城)
