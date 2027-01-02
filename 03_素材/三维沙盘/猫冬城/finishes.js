import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Fine guard hairs grow from a closed surface. A baked normal at the root
// keeps the tips in the same light as the cheek, including when seen edge-on.
export function coat(){
 const base=new T.SphereGeometry(1,32,20).toNonIndexed()
 const p=[],n=[],uv=[]
 const axis=new T.Vector3(),up=new T.Vector3(0,1,0),east=new T.Vector3()
 for(let i=0;i<1360;i++){
  const h=(i+.5)/680-1,a=i*2.3999632,r=Math.sqrt(1-h*h)
  axis.set(r*Math.cos(a),h,r*Math.sin(a))
  east.crossVectors(axis,up).normalize()
  const q=axis.clone().multiplyScalar(.997)
  const tip=q.clone().addScaledVector(axis,.022+.013*Math.sin(a*73))
  tip.y-=.021
  tip.z-=.031
  for(const v of [q.clone().addScaledVector(east,.011),q.clone().addScaledVector(east,-.011),tip]){
   p.push(...v.toArray());n.push(...axis.toArray());uv.push(a/6.28,(1+h)*.5)
  }
 }
 const tips=new T.BufferGeometry()
 for(const [k,data,len] of [['position',p,3],['normal',n,3],['uv',uv,2]])
  tips.setAttribute(k,new T.Float32BufferAttribute(data,len))
 return mergeGeometries([base,tips])
}

// Use model space on the coat and boards. Grain must turn with a house or
// the same horizontal stripe will wrap around a post, a kitten and its bowl.
export function surface(shader,furry){
 const header='varying vec3 stock,localFace;\n'
 shader.vertexShader=header+shader.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  stock=position;localFace=normal;
  #ifdef USE_INSTANCING
   vec3 span=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   stock*=span;
  #endif`)
 shader.fragmentShader=header+`
 float mottled(vec2 p){
  vec2 v=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  vec4 g=vec4(v.x+217.*v.y)+vec4(0.,1.,217.,218.);
  vec4 h=fract(sin(g)*5483.11);
  return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
 }`+shader.fragmentShader
 shader.fragmentShader=shader.fragmentShader.replace('// surface response',furry?fur:board)
}
const fur=`
 vec3 side=inverseTransformDirection(normal,viewMatrix);
 float grazing=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.6);
 float nearFace=1.-smoothstep(.009,.029,length(fwidth(stock)));
 vec2 flow=vec2(stock.x+.68*stock.z,stock.y-.24*stock.z);
 float strands=mottled(flow*vec2(387.,119.)+sin(46.*flow.yx)*1.39);
 float tabby=smoothstep(.46,.84,sin(stock.x*47.+sin(32.*stock.y)+2.5*sin(stock.z*12.)))*smoothstep(.012,.13,stock.y);
 vec3 dye=sqrt(diffuseColor.rgb);
 float bib=smoothstep(.67,.85,dye.g);
 float weight=(1.-.19*tabby*(1.-bib))*(1.+(strands-.5)*.43*nearFace);
 vec3 skyBounce=vec3(.163,.248,.397);
 float facing=clamp(.3+.53*side.y-.31*side.x,.0,1.);
 if(tide>1.5)skyBounce*=.46;
 float warmth=max(0.,side.x*.61+side.z*.37+side.y*.54);
 vec3 edge=skyBounce*(.2+.8*facing)+vec3(.285,.14,.055)*warmth*(1.-step(1.5,tide));
 outgoingLight=outgoingLight*weight+weight*(.14+dye)*edge*(.315+.6*grazing);
 outgoingLight+=.029*vec3(.74,.67,.78)*max(0.,-side.y)*(.4+dye);
`
const board=`
 float wood=smoothstep(.03,.13,diffuseColor.r-diffuseColor.b)*(1.-snow);
 if(wood>.001 && distanceFade<1.){
  vec3 ax=abs(localFace);
  vec2 panel=ax.y>.61?stock.xz:vec2(ax.x>.63?stock.z:stock.x,stock.y);
  float plank=panel.y*4.52;
  float seam=1.-smoothstep(.055,.51,fwidth(plank));
  float cut=1.-smoothstep(.008,.057,abs(fract(plank)-.5));
  float coarse=mottled(vec2(panel.x*.69,plank*1.96));
  float shift=sin(4.*panel.x+plank*.67)+.47*sin(plank+1.84*panel.x)+coarse;
  vec2 grain=vec2(panel.x*4.8,panel.y*111.+shift*2.55);
  float tooth=mottled(grain)+.39*mottled(grain*vec2(4.,2.4));
  float wear=.4*coarse+.6*mottled(vec2(panel.x*2.,floor(plank+.5)));
  outgoingLight*=1.+wood*seam*(.228*(tooth-.67)+.276*(wear-.45)-.30*cut);
  outgoingLight+=wood*pow(wear,4.)*.031*vec3(1.,.87,.69)*(1.-distanceFade);
 }
 if(snow>.14){
  vec2 windward=vec2(place.x+.6*place.z,place.z+place.y*1.5);
  float dust=mottled(windward*8.)-.5;
  float swell=mottled(windward*vec2(.4,1.2))-.5;
  float level=1.-smoothstep(.05,.35,length(fwidth(windward)));
  outgoingLight*=1.+snow*level*(.10*dust+.115*swell);
  float glint=smoothstep(.92,.998,mottled(windward*92.));
  outgoingLight+=.25*glint*snow*(1.-distanceFade)*reflectedLight.directDiffuse;
 }`

// Body measurements locate the neck. Only the cheek width scales the skull,
// ears and features, so turning the head cannot shear them.
export function headFrame(x,y,z,yaw,size,[width,height,length]){
 const unit=size*width
 return new T.Matrix4().makeRotationY(yaw)
  .scale(new T.Vector3(unit,unit,unit))
  .setPosition(x*size*width,y*size*height,z*size*length)
}
