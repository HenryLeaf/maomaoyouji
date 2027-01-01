import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {residents} from '../../../../../共同营造/猫.js'
export const {catModel,contact,touchCat,watch}=residents(T,mergeGeometries)
export function populate(scene,fairCats,animals,cx,tread){
 function resident(group,offset,north,coat,pose,size,yaw,look){
  catModel(group,animals,{x:cx(north)+offset,y:tread(north),z:-north,coat,pose,size,yaw,look,seed:north})
 }
 resident(scene,-.18,50.6,'peach','stand',1,.27,.93)
 resident(scene,1.42,64.1,'tux','sit',.97,0,-.52)
 resident(scene,-1.57,77.24,'brown','loaf',.8,.68,-.07)
 resident(scene,1.64,22.48,'blue','sleep',1.03,-.64,0)
 resident(scene,-1.46,37.16,'ginger','stand',.85,.32,1.13)
 resident(scene,-1.27,106.3,'snow','loaf',.94,.05,.42)
 resident(scene,1.36,134,'chestnut','sit',1.03,-1,-.44)
 resident(scene,-1.63,163,'tortie','stand',.96,.07,1.12)
 resident(fairCats,1.05,51.2,'patches','sit',.91,.42,.74)
 resident(fairCats,.57,52.19,'honey','stand',.70,-.17,1.46)
 resident(fairCats,1.03,63.44,'blue','loaf',1,-.8,-.72)
 resident(fairCats,-.95,64.69,'tortie','loaf',.89,-1.5,-.24)
 resident(fairCats,.84,65.66,'ginger','stand',.76,.06,1.22)
 resident(fairCats,-.93,78.56,'tux','stand',.72,Math.PI,1.4)
 resident(fairCats,.83,79.13,'grey','sit',.91,1.5,-.17)
 resident(fairCats,.98,79.84,'snow','loaf',.66,1.65,.26)
 resident(fairCats,-.84,92.56,'saddle','sit',.87,-1.45,-.42)
 resident(fairCats,1.01,93.83,'brown','sit',1.08,.67,.54)
}
