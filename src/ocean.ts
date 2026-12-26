import * as T from 'three'
export const V = T.Vector3,
  sin = Math.sin,
  cos = Math.cos,
  pi = Math.PI,
  tau = 2 * pi
let seed = 45343
export function rand() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 4294967296
}
export const range = (a: number, b: number) => a + (b - a) * rand()
export const pick = <A>(l: A[]) => l[Math.floor(rand() * l.length)]
export const clamp = (t: number, a = 0, b = 1) => Math.min(b, Math.max(a, t))
export function smooth(a: number, b: number, x: number) {
  let t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const table = Float32Array.from({ length: 65536 }, rand)
export function noise(x: number, y: number, s = 256) {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = smooth(0, 1, x - i),
    v = smooth(0, 1, y - j)
  const a = i & (s - 1),
    b = (i + 1) & (s - 1),
    c = (j & (s - 1)) * 256,
    d = ((j + 1) & (s - 1)) * 256
  return (
    (table[a + c] * (1 - u) + table[b + c] * u) * (1 - v) + (table[a + d] * (1 - u) + table[b + d] * u) * v
  )
}
// Pack a tileable fractal height field, a light concentration map, and wave gradients.
function oceanTexture() {
  const n = 512,
    data = new Uint8Array(n * n * 4),
    heights = new Float32Array(n * n),
    light = new Float32Array(n * n)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = i / n,
        z = j / n,
        k = i + j * n
      let f = 0
      for (let s = 8, a = 0.47; s <= 256; s *= 2, a *= 0.56) f += a * noise(x * s, z * s, s)
      data[k * 4] = Math.min(255, f * 255)
      heights[k] =
        0.55 * noise(8 * x, 8 * z, 8) + 0.31 * noise(16 * x, 16 * z, 16) + 0.14 * noise(32 * x, 32 * z, 32)
    }
  function h(i: number, j: number) {
    return heights[(i & 511) + (j & 511) * n]
  }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const dx = h(i + 2, j) - h(i - 2, j),
        dy = h(i, j + 2) - h(i, j - 2),
        k = i + j * n
      data[4 * k + 2] = clamp(0.5 + dx * 3) * 255
      data[4 * k + 3] = clamp(0.5 + dy * 3) * 255
      const x = i + dx * 116,
        y = j + dy * 116,
        ix = Math.floor(x),
        iy = Math.floor(y),
        fx = x - ix,
        fy = y - iy
      for (let a = 0; a <= 1; a++)
        for (let b = 0; b <= 1; b++)
          light[((ix + a) & 511) + ((iy + b) & 511) * n] += (a ? fx : 1 - fx) * (b ? fy : 1 - fy)
    }
  for (let i = 0; i < light.length; i++) data[4 * i + 1] = Math.min(255, light[i] * 47)
  const tex = new T.DataTexture(data, n, n)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}
export const atlas = oceanTexture()
export const clock = { value: 0 },
  torch = { value: 0 },
  eyeDir = { value: new V() },
  pulse = { value: 100 },
  aspect = { value: 1 }
export const bloom = { value: new T.Vector4(0, 0, 0, 0) }
export const shower = { value: 0 }
export const daylight = { value: 1 }
// Four local silhouettes, projected in the direction of the underwater sun.
// Each pair stores a position/opacity and heading/inverse radii.
export const shadows = Array.from({ length: 8 }, () => new T.Vector4(0, 0, 0, 0))
export const shared = {
  swimmers: { value: shadows },
  bloom,
  rain: shower,
  day: daylight,
  tm: clock,
  beam: torch,
  look: eyeDir,
  waves: { value: atlas },
  pulse,
  aspect,
}
export const common = `
uniform float tm,beam,pulse,aspect,day,rain;
uniform vec3 look;
uniform sampler2D waves;
const vec3 L=normalize(vec3(.36,.52,-.91));
float sat(float t){return clamp(t,0.,1.);}
vec3 water(vec3 rd,float d){
 float dark=smoothstep(7.,32.,-cameraPosition.y);
 float sun=max(0.,dot(rd,L));
 float h=sat(.36+rd.y*.96);
 vec3 col=mix(vec3(.004,.062,.215),vec3(.013,.72,.89),h);
 col+=vec3(.12,.31,.24)*pow(sun,5.)+vec3(.70,.69,.51)*pow(sun,28.);
 // Project moving light sheets along the sun axis
 vec2 uv=rd.xz-rd.y*L.xz/L.y;
 float ang=atan(uv.y,uv.x+.00001)/6.2831853;
 vec2 q=vec2(ang*4.,.4+tm*.014+rd.y*.014);
 float ray=texture2D(waves,q).r*.7+texture2D(waves,q*vec2(2.,1.)-tm*.008).r*.3;
 float shaft=smoothstep(.47,.82,ray)*(.36+.65*sun)*smoothstep(0.,17.,d);
 // Break the broad light cones into smaller drifting strands.
 float threads=texture2D(waves,vec2(ang*13.+tm*.006,rd.y*.036-tm*.012)).r;
 shaft*=.45+.78*smoothstep(.28,.7,threads);
 col+=vec3(.34,.59,.55)*shaft;
 col+=vec3(.18,.36,.24)*pow(sun,12.)*threads*smoothstep(.0,14.,d);
 col=mix(col,vec3(.014,.035,.108)+h*vec3(.01,.085,.18),dark*.99);
 float abyss=smoothstep(34.,78.,-cameraPosition.y);
 float zone=-cameraPosition.z;
 vec3 biome=mix(vec3(.014,.14,.165),vec3(.19,.054,.049),smoothstep(157.,190.,zone));
 biome=mix(biome,vec3(.048,.023,.125),smoothstep(233.,265.,zone));
 biome=mix(biome,vec3(.008,.115,.236),smoothstep(352.,390.,zone));
 biome=mix(biome,vec3(.32,.058,.028),smoothstep(449.,489.,zone));
 biome=mix(biome,vec3(.112,.018,.23),smoothstep(540.,573.,zone));
 biome=mix(biome,vec3(.025,.23,.285),smoothstep(110.,146.,cameraPosition.x));
 float pit=1.-smoothstep(10.,20.,length(cameraPosition.xz-vec2(26.,-58.)));
 biome=mix(biome,vec3(.023,.014,.117)+vec3(.018,.25,.32)*h*h+vec3(.12,.42,.51)*shaft,pit);
 float reach=smoothstep(650.,706.,zone);
 vec3 veil=mix(vec3(.016,.032,.16),vec3(.02,.33,.38),pow(h,1.6));
 veil+=vec3(.13,.19,.31)*shaft+vec3(.087,.012,.125)*sin(uv.x*4.+tm*.1)*h;
 biome=mix(biome,veil,reach);
 col=mix(col,biome*(.45+h*.68),abyss*.85);
 col*=mix(vec3(.14,.19,.36),vec3(1.),max(day,dark*.84));
 return col+vec3(.23,.33,.32)*beam*smoothstep(.93,1.,dot(rd,look))*min(.35,d*.015);
}
float haze(float d){ d*=mix(1.,.70,smoothstep(650.,715.,-cameraPosition.z));return 1.-exp(-.039*d-.00096*d*d);}
float caustic(vec3 p){
 vec2 uv=(p.xz-p.y*L.xz/L.y)*.129;
 vec2 delta=texture2D(waves,uv*.65+tm*.021).ba-.5;
 float a=texture2D(waves,uv+delta*.052+tm*vec2(.021,.005)).g;
 float b=texture2D(waves,uv.yx-delta*.047-tm*.013).g;
 return max(0.,(a+b)*.85-.23);
}
`
export const vert = `
varying vec3 p,n,c;
uniform float tm;uniform vec3 tint;
void main(){
 vec3 pos=position;
 #ifdef FISH
 float tail=max(0.,.23-position.x);
 float phase=tm*7.2+instanceMatrix[3].x*.47+dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz)*5.;
 pos.z+=sin(phase+position.x*6.4)*tail*tail*.32;
 pos.y+=sin(phase*.5)*tail*.019;
 #endif
 vec3 norm=normal;
 #ifdef USE_INSTANCING
 pos=(instanceMatrix*vec4(pos,1.)).xyz;
 norm=mat3(instanceMatrix)*normal;
 #endif
 p=(modelMatrix*vec4(pos,1.)).xyz;
 #ifdef SWAY
 p.x+=uv.x*(.12*sin(1.8*p.y+tm*1.1+p.x*.43)+.08*cos(tm*.78+p.z));
 p.z+=uv.x*.063*sin(tm+p.x);
 #endif
 n=mat3(modelMatrix)*norm;
 c=tint;
 #ifdef USE_COLOR
 c*=color;
 #endif
 c=sqrt(max(c,vec3(0.)));
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
export const frag =
  common +
  `
varying vec3 p,n,c;
uniform float alpha;
#if defined(SAND) || defined(STONE) || defined(REEF)
uniform vec4 swimmers[8];
float canopy(vec3 pt){
 float shade=0.;
 for(int i=0;i<8;i+=2){
   vec4 caster=swimmers[i];
   float gap=caster.y-pt.y;
   vec4 rim=swimmers[i+1];
   // Elliptic penumbra widens as the animal rises away from the bottom.
   vec2 q=pt.xz-caster.xz+vec2(.39,-.73)*gap;
   vec2 uv=vec2(dot(q,rim.xy),dot(q,rim.yx*vec2(-1.,1.)))*rim.zw;
   float edge=1.+.19*max(0.,gap);
   float body=1.-smoothstep(.09,edge*edge,dot(uv,uv));
   shade=max(shade,caster.w*body*smoothstep(.0,.32,gap)*(1.-smoothstep(1.,7.,gap)));
 }
 return 1.-shade;
}
#endif
uniform vec4 bloom;
void main(){
 vec3 dir=p-cameraPosition;float d=length(dir);vec3 rd=dir/d;
 vec3 normal=normalize(n);
 if(dot(normal,rd)>0.)normal=-normal;
 vec3 base=c;
 float occ=1.;
 #if defined(STONE) || defined(SAND) || defined(REEF)
 vec2 tc=p.xz+p.y*vec2(.68,.83);
 vec4 mask=texture2D(waves,tc*.26);
 vec4 grain=texture2D(waves,tc*1.47);
 float val=mask.r*.58+grain.r*.42;
 #ifdef STONE
 normal=normalize(normal+(vec3(mask.b,grain.a,mask.a)-.5)*1.9+(vec3(grain.b,mask.a,grain.a)-.5)*1.2);
 base=mix(base,vec3(.34,.51,.235),smoothstep(.48,.78,val)*max(0.,normal.y));
 base*=.15+val*1.39;
 base*=.72+texture2D(waves,tc*3.57).r*.52;
 #endif
 #ifdef REEF
 base*=.62+.53*val+.25*texture2D(waves,tc*5.).r;
 normal=normalize(normal+(vec3(grain.b,mask.a,grain.a)-.5)*.48);
 #endif
 #ifdef SAND
 float ripple=sin(19.*tc.y+4.*tc.x+mask.r*5.+sin(tc.x*3.));
 base*=.74+val*.44+ripple*.067;
 if(p.z<-720.){
   float tide=texture2D(waves,p.xz*.023).r;
   base*=.68+.73*tide;
   base+=vec3(.04,.28,.24)*smoothstep(.43,.68,tide);
   base+=vec3(.11,.37,.55)*smoothstep(.60,.69,val)*(.6+.4*sin(tm*2.+p.x*.74));
 }
 if(abs(p.x-26.)<16. && abs(p.z+58.)<17.){
   float cliff=1.-smoothstep(.15,.77,normal.y);
   float bed=sin(p.y*2.8+mask.r*3.5+p.z*.5);
   base=mix(base,vec3(.23,.31,.39)*(.43+val+.18*bed),cliff);
   base+=vec3(.014,.24,.33)*smoothstep(.67,.76,val)*cliff;
   normal=normalize(normal+cliff*(mask.baa-.5)*.7);
 }
 float fleck=texture2D(waves,tc*5.31).r;
 base*=.91+.17*fleck;
 base+=vec3(.18,.14,.07)*smoothstep(.66,.77,fleck);
 normal=normalize(normal+vec3(.08*(fleck-.5),0.,ripple*.18));
 #endif
 #endif
 #if defined(SAND) || defined(STONE) || defined(REEF)
 if(d<18. && p.y>-27.)occ=mix(canopy(p),1.,smoothstep(13.,18.,d));
 #endif
 float lit=max(0.,dot(normal,L));
 float sky=sat(.46+.54*normal.y);
 float cave=smoothstep(18.,24.,-p.x)*(1.-smoothstep(38.,46.,-p.x))*(1.-smoothstep(2.,5.,abs(p.z+2.)))*smoothstep(6.,11.,-p.y);
 float deep=max(cave*.94,smoothstep(5.,32.,-p.y));
 vec3 illum=(vec3(.11,.26,.37)+vec3(.23,.32,.34)*sky)*mix(1.,.54,deep);
 illum+=cave*vec3(.085,.27,.65)*(.64+.33*sin(1.5*p.x+tm*.33));
 float stripe=deep>.999?0.:caustic(p);
 illum*=mix(vec3(.57,.69,.83),vec3(1.),occ);
 illum+=(vec3(.79,.74,.57)+stripe*vec3(1.18,1.27,1.05))*lit*(1.-deep*.98)*occ;
 illum*=mix(vec3(.17,.26,.42),vec3(1.),max(day,deep));
 float lamp=beam*smoothstep(.897,.993,dot(look,rd))/(1.+.025*d*d);
 illum+=lamp*vec3(1.32,1.22,1.04)*(.4-.8*dot(rd,normal));
 #if defined(REEF) || defined(FISH)
 illum+=vec3(.62,.36,.31)*(1.-deep*.92);
 #endif
 #ifdef MARINE_METAL
 vec2 steel=p.xz+p.y*vec2(.67,.46);
 vec4 patina=texture2D(waves,steel*1.2);
 vec4 oxide=texture2D(waves,steel*4.7);
 float rust=smoothstep(.48,.71,.59*patina.r+.41*oxide.r);
 base=mix(base,vec3(.24,.13,.068),rust*.65);
 normal=normalize(normal+vec3(patina.ba-.5,oxide.r-.5)*.24);
 base*=.72+.5*oxide.r;
 illum+=vec3(.16,.16,.19);
 #endif
 #ifdef ANIMAL
 // Warm bounce off the sand and a cool highlight from the surface.
 illum+=mix(vec3(.34,.21,.15),vec3(.18,.23,.25),sky)*(1.-deep*.48);
 illum+=vec3(.12,.19,.21)*sky*sky*(1.-deep);
 #endif
 #ifdef SWAY
 illum+=vec3(.30,.48,.22);
 #endif
 if(p.z<-650.)illum+=vec3(.31,.23,.39)*(.71+.36*sky+.2*sin(tm*.62+p.x*.26+p.z*.15));
 if(p.y< -26. && p.z> -78. && p.z < -39.){
   float well=1.-smoothstep(4.,16.,length(p.xz-vec2(26.,-58.)));
   float corona=1.-smoothstep(0.,7.5,length(p-vec3(26.,-77.,-56.)));
   illum+=well*vec3(.19,.3,.5)+corona*vec3(.18,.39,.42)*(.8+.16*sin(tm*2.));
 }
 #ifdef FRY
 // A soft fill keeps the rescue fish readable in the shaded wreck and cave.
 illum = .7*illum+vec3(.61,.52,.48);
 #endif
 vec3 col=base*illum;
 #ifdef REEF
 if(bloom.w>0.){float r=distance(bloom.xyz,p);float light=(1.-smoothstep(0.3,2.45,r))*bloom.w;col+=light*(vec3(.46,1.35,1.13)+.36*cos(vec3(0.,2.,4.)+r*5.-tm*4.));}
 #endif
 if(p.x>110.&&p.z<-100.&&p.z>-240.)col+=base*vec3(.24,.21,.16)*deep;
 else if((p.z<-168.&&p.z>-247.)||(p.z<-475.&&p.z>-550.))col+=base*vec3(.53,.16,.06)*deep;
 #if defined(ANIMAL) || defined(FISH) || defined(MARINE_METAL)
 float rim=pow(sat(1.+dot(rd,normal)),3.);
 col+=vec3(.24,.51,.55)*rim*(.36+.64*sky)+vec3(.52,.82,.85)*pow(max(0.,dot(normal,normalize(L-rd))),32.)*.45;
 #endif
 #ifdef GLOW
 col+=base*(1.25+.19*sin(tm*2.+p.y));
 if(alpha<.65){
   float fresnel=pow(1.-sat(dot(normal,-rd)),2.);
   col=mix(col,base*vec3(.8,1.15,1.46)+vec3(.41,.82,1.)*fresnel,.77);
 }
 #endif
 col*=exp(-max(d-2.,0.)*vec3(.034,.009,.002)*mix(1.,.48,smoothstep(661.,735.,-p.z)));
 #ifdef GLOW
 if(p.z< -711.)col*=1.23;
 #endif
 col=mix(col,water(rd,d),haze(d));
 col+=vec3(.12,.74,.71)*max(0.,1.-abs(d-pulse)*3.);
 gl_FragColor=vec4(col,alpha);
}`
export function surface(kind: string, colors = true, tint = new T.Color('white'), opacity = 1) {
  const mat = new T.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    uniforms: { ...shared, tint: { value: tint }, alpha: { value: opacity } },
    vertexColors: colors,
    defines: { [kind]: 1 },
    side: T.DoubleSide,
    transparent: opacity < 1,
    depthWrite: opacity >= 1,
  })
  mat.name = kind
  mat.opacity = opacity
  return mat
}
export function dress(group: T.Group, isAnimal = false, glow = false) {
  group.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const m = o.material
    o.material = surface(
      glow || m.name === 'glow' ? 'GLOW' : isAnimal ? 'ANIMAL' : 'STONE',
      !!o.geometry.attributes.color,
      m.color,
      m.opacity,
    )
  })
}
export const skyFrag =
  common +
  `
varying vec3 ray;
void main(){
 vec3 rd=normalize(ray);
 vec3 col=water(rd,80.);
 if(rd.y>.01){
  vec2 uv=(cameraPosition.xz-cameraPosition.y*rd.xz/rd.y)*.106;
  vec4 a=texture2D(waves,uv+tm*.016);
  vec4 b=texture2D(waves,uv.yx*1.73-tm*.023+.07*a.ba);
  vec3 wn=normalize(vec3((a.b+b.a-1.)*1.8,1.,(a.a+b.b-1.)*1.8));
  float f=dot(wn,rd);
  float shine=pow(max(0.,dot(reflect(-rd,wn),L)),19.);
  float windowEdge=smoothstep(.55,.78,f);
  vec3 sea=mix(vec3(.014,.22,.36)+vec3(.0,.24,.23)*a.r,vec3(.44,.91,.98),windowEdge);
  sea+=vec3(.22,.34,.37)*smoothstep(.36,.71,b.r)*windowEdge;
  sea+=vec3(1.,.99,.88)*(shine+.34*(a.g+b.g)+pow(max(dot(rd,L),0.),32.)*.54);
  if(rain>.001 && rd.y>.22){
    vec2 tile=uv*8.;
    float seed=fract(dot(floor(tile),vec2(.371,.789)));
    float age=fract(tm*1.9+seed*9.);
    float d=length(fract(tile)-.5);
    float ring=1.-smoothstep(.012,.052,abs(d-age*.46));
    sea+=rain*smoothstep(.22,.72,rd.y)*(vec3(.38,.81,.92)*ring*(1.-age)-sea*.18);
  }
  col=mix(col,sea*mix(vec3(.10,.16,.30),vec3(1.),day),exp(.052*cameraPosition.y/rd.y)*smoothstep(.05,.32,rd.y)*(1.-smoothstep(9.,28.,-cameraPosition.y)));
 }
 gl_FragColor=vec4(col,1.);
}`
export function sky() {
  let m = new T.Mesh(
    new T.BoxGeometry(2, 2, 2),
    new T.ShaderMaterial({
      uniforms: shared,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 ray;void main(){ray=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,
      fragmentShader: skyFrag,
    }),
  )
  m.name = 'sky'
  m.frustumCulled = false
  m.renderOrder = 5
  return m
}
