export function makeRiver(T){
function mirrorRiver(){
 const reflected=new T.PerspectiveCamera(),rt=new T.WebGLRenderTarget(512,288)
 const plane=new T.Plane(),normal=new T.Vector3(0,1,0)
 const u={image:{value:rt.texture},mirror:{value:new T.Matrix4()},wet:{value:0}}
 const forward=new T.Vector3(),up=new T.Vector3(),viewPlane=new T.Vector4()
 function refresh(renderer,scene,camera,water,enabled){
  u.wet.value=0
  if(!enabled||camera.position.y<.2||camera.position.y>53)return
  camera.updateMatrixWorld()
  if(!new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)).intersectsObject(water))return
  reflected.position.copy(camera.position);reflected.position.y*=-1
  camera.getWorldDirection(forward);forward.y*=-1
  up.set(0,1,0).applyQuaternion(camera.quaternion);up.y*=-1
  reflected.up.copy(up);reflected.lookAt(forward.add(reflected.position));reflected.updateMatrixWorld()
  const projection=reflected.projectionMatrix.copy(camera.projectionMatrix)
  u.mirror.value.multiplyMatrices(projection,reflected.matrixWorldInverse)
  plane.set(normal,0).applyMatrix4(reflected.matrixWorldInverse)
  viewPlane.set(...plane.normal.toArray(),plane.constant)
  const corner=new T.Vector4(Math.sign(viewPlane.x),Math.sign(viewPlane.y),1,1).applyMatrix4(camera.projectionMatrixInverse)
  const dot=viewPlane.dot(corner)
  if(dot<.0001)return
  viewPlane.multiplyScalar(2/dot)
  const row=projection.elements
  row[2]=viewPlane.x;row[6]=viewPlane.y;row[10]=1+viewPlane.z;row[14]=viewPlane.w
  reflected.projectionMatrixInverse.copy(projection).invert()
  const target=renderer.getRenderTarget(),pending=renderer.shadowMap.needsUpdate
  water.visible=false;renderer.shadowMap.needsUpdate=false
  try{
   renderer.setRenderTarget(rt);renderer.render(scene,reflected)
   u.wet.value=1
  }finally{
   renderer.setRenderTarget(target);water.visible=true;renderer.shadowMap.needsUpdate=pending
  }
 }
 return {u,refresh}
}

return {mirrorRiver}
}
