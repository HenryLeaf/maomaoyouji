// Roof outlines, including eaves. The open end of a porch looks down local +Z.
export function lot(x,z,w,d,a=0) {
 const c=Math.cos(a),s=Math.sin(a)
 return {x,z,w,d,a,c,s,r:Math.hypot(w,d)*.5}
}
export function inside(h,x,z,margin=0){
 const dx=x-h.x,dz=z-h.z
 return Math.abs(dx*h.c-dz*h.s)<h.w/2+margin&&Math.abs(dx*h.s+dz*h.c)<h.d/2+margin
}
function separates(h,k,gap){
 const x=k.x-h.x,z=k.z-h.z
 const c=Math.abs(h.c*k.c+h.s*k.s),s=Math.abs(h.c*k.s-h.s*k.c)
 return Math.abs(x*h.c-z*h.s)>=(h.w+c*k.w+s*k.d)/2+gap||
  Math.abs(x*h.s+z*h.c)>=(h.d+s*k.w+c*k.d)/2+gap
}
export function intersects(h,k,gap=.14){
 const dx=h.x-k.x,dz=h.z-k.z
 if(dx*dx+dz*dz>(h.r+k.r+gap*2)**2)return false
 return !separates(h,k,gap)&&!separates(k,h,gap)
}
// Major routes follow the atlas. Shorter lanes and folds between them are a model study.
export const alleys=[
 'M196 317 Q183 348 216 383 T248 422 M219 319 Q224 290 276 252',
 'M248 422 Q276 449 265 467 M253 357 Q264 328 296 310',
 'M351 408 Q389 408 386 445 M369 315 Q378 338 430 349',
 'M370 311 Q374 282 390 278 M440 390 Q472 364 508 390 T552 398',
 'M426 303 Q468 286 517 302 M501 332 Q520 342 558 332 T587 343',
 'M445 290 Q438 261 463 244 M560 275 Q535 262 502 273 T466 264',
 'M618 326 Q609 283 632 270 M652 311 Q672 291 718 311',
 'M617 365 Q623 391 655 389 M622 423 Q614 448 576 469',
 'M675 349 Q713 360 745 339 M705 314 Q691 334 712 372 L711 398',
 'M756 246 Q792 259 802 321 M800 286 Q821 272 862 289',
 'M754 307 Q825 298 870 305 M822 363 Q827 404 872 419 L903 414',
 'M748 397 Q786 408 810 370 M790 415 Q786 453 744 468',
 'M885 373 Q859 381 865 430 T848 490 M870 279 Q928 270 946 333 T986 392',
 'M862 229 Q922 240 931 288 M966 364 Q1002 445 946 484',
 'M538 446 Q536 484 577 488 T635 481 M559 503 Q545 547 590 538',
 'M392 478 Q437 505 483 509 T548 533 M292 441 Q319 482 370 478',
 'M627 539 Q657 562 714 544 T815 525 M818 508 Q867 494 921 453',
 'M611 182 Q672 195 716 189 T841 212 M695 227 Q701 197 727 190',
 'M138 328 Q150 376 198 400 M142 334 Q141 306 176 285'
]
