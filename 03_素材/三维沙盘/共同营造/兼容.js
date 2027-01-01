import {softwareRenderer} from './光栅.js'
export function rendererFor(T,options){
 const canvas=document.createElement('canvas')
 try{
  const context=location.search.includes('lite')?null:canvas.getContext('webgl2',options)
  if(context)return new T.WebGLRenderer({...options,canvas,context})
 }catch(e){console.warn('切换到兼容绘制',e)}
 const r=softwareRenderer(),resize=r.setSize
 let w=0,h=0
 r.setSize=(x,y)=>{w=x;h=y;resize(x,y)}
 r.getSize=v=>v.set(w,h)
 r.getPixelRatio=()=>1
 r.capabilities={maxSamples:0}
 r.soft=true
 return r
}
