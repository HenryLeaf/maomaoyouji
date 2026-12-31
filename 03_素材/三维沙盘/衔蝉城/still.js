import * as T from 'three'

// A locked camera sees the same city between turns of the wheel. Save colour
// and depth together, so the basket can disappear behind a post on an orbit.
// Layer 1 contains only the moving parts and the shared lights.
export function still(renderer,scene,cam){
 let cache
 const pass=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:{paint:{value:null},depth:{value:null}},
  depthFunc:T.AlwaysDepth,
  vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`uniform sampler2D paint,depth;varying vec2 st;
   void main(){
    gl_FragColor=texture2D(paint,st);
    gl_FragDepth=texture2D(depth,st).x;
    #include <colorspace_fragment>
   }`
 }))
 pass.frustumCulled=false
 const size=new T.Vector2()
 scene.traverse(obj=>{if(obj.isLight)obj.layers.enable(1)})
 function clear(){
  if(cache){cache.dispose();cache=null}
 }
 function render(dirty){
  if(!cache){
   renderer.getDrawingBufferSize(size)
   cache=new T.WebGLRenderTarget(size.x,size.y,{
    depthTexture:new T.DepthTexture(size.x,size.y,T.UnsignedIntType),
    colorSpace:T.SRGBColorSpace,samples:Math.min(4,renderer.capabilities.maxSamples)
   })
   pass.material.uniforms.paint.value=cache.texture
   pass.material.uniforms.depth.value=cache.depthTexture
   dirty=true
  }
  if(dirty){
   cam.layers.set(0)
   renderer.setRenderTarget(cache)
   renderer.render(scene,cam)
   renderer.setRenderTarget(null)
  }
  renderer.render(pass,cam)
  renderer.autoClear=false
  cam.layers.set(1)
  renderer.render(scene,cam)
  renderer.autoClear=true
  cam.layers.set(0);cam.layers.enable(1)
 }
 return {render,clear}
}
