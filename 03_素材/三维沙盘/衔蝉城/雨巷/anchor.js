import {metrics} from '../../共同营造/世界.js'
// City X northing grid -> local metres. Keep the four real flights and gate.
export const m=metrics.衔蝉城
export const origin=18
export const N=n=>(n-origin)*m
export const north=n=>n/m+origin
export const risers=(z,next)=>Math.ceil((next-z)/.173)
export function landings(deck){
 const levels=deck.map(h=>(h-deck[1])*m)
 const flights=[1,2,3,4].map(i=>{
  const start=N(i*22+6),run=10*m,steps=risers(deck[i],deck[i+1])
  return {i,start,run,steps,bottom:levels[i],rise:(levels[i+1]-levels[i])/steps}
 })
 function height(n){
  for(const f of flights){
   if(n<f.start)return f.bottom
   if(n<f.start+f.run)return f.bottom+(1+Math.floor((n-f.start)*f.steps/f.run))*f.rise
  }
  return levels[5]
 }
 return {flights,height}
}
