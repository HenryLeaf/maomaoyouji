// Drag the panorama. A right/up stroke looks left/down, including in orbit.
export const dragSign=-1
// Convert to the camera's own convention only at the point of use.
export function lookDelta(dx,dy,horizontal,vertical=horizontal){
 return {right:dragSign*dx*horizontal,up:-dragSign*dy*vertical}
}
