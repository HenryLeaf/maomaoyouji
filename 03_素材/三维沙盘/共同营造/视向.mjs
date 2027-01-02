// Screen Y grows downwards. Angles are positive to the right and upwards.
// Convert to the camera's own convention only at the point of use.
export function lookDelta(dx,dy,horizontal,vertical=horizontal){
 return {right:dx*horizontal,up:-dy*vertical}
}
