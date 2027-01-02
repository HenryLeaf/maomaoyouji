export const iceField=`
vec2 iceAt(vec2 p){
 vec2 base=floor(p),f=fract(p);
 float first=9.,second=9.,seed=0.;
 for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){
  vec2 a=vec2(float(j),float(k));
  vec2 q=base+a;
  vec2 h=fract(sin(vec2(dot(q,vec2(13.7,78.91)),dot(q,vec2(36.2,18.3))))*4583.);
  vec2 d=f-a-.13-.74*h;
  float r=dot(d,d);
  if(r<first){second=first;first=r;seed=h.y;}
  else second=min(second,r);
 }
 return vec2(sqrt(second)-sqrt(first),seed);
}`

// Keep the cap rail, inner boards and outer planking on the same sheer
// curve. This also supplies a continuous silhouette when looking out from
// inside the boat, where the gaps between separate boxes used to show.
