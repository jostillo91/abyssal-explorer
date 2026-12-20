import * as T from 'three'

const { sin, cos, PI } = Math

// Pip faces local +Z. Paint in object space so the markings follow the skin,
// even on the back of her tail. Output colors here are already display RGB.
const vertex = `
varying vec3 p,N,E;
varying vec2 st;
uniform float beat, strength;
uniform int part;
void main(){
 p=position;st=uv;
 vec3 v=p;
 if(part==2){
   v.z+=sin(beat-2.4*uv.y)*strength*uv.y*uv.y;
   v.z+=.018*sin(uv.x*19.)*uv.y;
 }
 vec4 eye=modelViewMatrix*vec4(v,1.);
 E=-eye.xyz; N=normalMatrix*normal;
 gl_Position=projectionMatrix*eye;
}`
const fragment = `
varying vec3 p,N,E;
varying vec2 st;
uniform float time, talk, joy, shade;
uniform vec2 gaze;
uniform int part;
float disk(vec2 v,float r){float d=length(v);float a=max(.002,fwidth(d));return 1.-smoothstep(r-a,r+a,d);}
float diamond(vec2 v,float size){
 float d=abs(v.x)*1.42+abs(v.y);
 return 1.-smoothstep(size-.006,size+.006,d);
}
void main(){
 vec3 n=normalize(N),e=normalize(E);
 if(!gl_FrontFacing)n=-n;
 vec3 l=normalize(vec3(-.38,.79,.51));
 float key=dot(n,l),edge=pow(1.-clamp(dot(n,e),0.,1.),2.7);
 vec3 col;
 if(part==1){
   vec2 b=p.xy;
   vec2 a=b-gaze;
   float r=length(a);
   float rays=sin(atan(a.y,a.x)*46.+sin(r*14.));
   vec3 iris=mix(vec3(.02,.10,.23),vec3(.08,.85,.96),clamp(.37-a.y*.76+.055*rays,0.,1.));
   iris=mix(iris,vec3(.035,.06,.19),smoothstep(.725,.82,r));
   iris=mix(iris,vec3(.032,.052,.14)+.045*a.y,disk(a,.575));
   col=mix(vec3(.99,1.,1.)-.15*dot(b,b),iris,disk(a,.84));
   col+=vec3(.04,.115,.175)*smoothstep(.16,.55,b.y);
   col=mix(col,vec3(1.),disk(a-vec2(-.26,.33),.211));
   col=mix(col,vec3(.78,1.,1.),disk(a-vec2(.29,-.31),.088));
   col=mix(col,vec3(.085,.092,.21),smoothstep(.938,.987,length(b)));
 }else{
   if(part==2){
     float s=st.x,h=st.y;
     float lines=pow(abs(cos(3.14159*s*8.)),12.);
     col=mix(vec3(.02,.49,.72),vec3(.12,.98,.88),smoothstep(.0,.86,h));
     col+=lines*.135*smoothstep(.05,.39,h);
     col=mix(col,vec3(.9,1.,.81),smoothstep(.85,.94,h)*.93);
     col+=.18*pow(abs(s-.5)*2.,6.);
   }else{
     float y=p.y;
     col=mix(vec3(1.,.435,.092),vec3(1.,.825,.12),smoothstep(-.56,.46,y+.07*sin(4.*p.z)));
     col=mix(col,vec3(1.,.97,.76),1.-smoothstep(-.38,-.355,y-.17*max(p.z,0.)+.075*p.x*p.x));
     // Double turquoise saddle and a scatter of warm spots along the flanks.
     float z=p.z+.22*y*y;
     float bands=1.-smoothstep(.0,.025,min(abs(z+.62)-.102,abs(z+.94)-.053));
     col=mix(col,vec3(.05,.81,.81)+.12*y,bands*smoothstep(-.43,.0,y));
     vec2 b=vec2(abs(p.x),y);
     if(p.z>.24){
       vec2 cheek=(b-vec2(.66,-.135))*vec2(.75,1.23);
       col=mix(col,vec3(1.,.38,.265),.86*(1.-smoothstep(.064,.172,length(cheek))));
       float marks=diamond(vec2(b.x,y-.57),.106)+diamond(b-vec2(.215,.536),.062);
       marks+=disk(b-vec2(.644,-.12),.022)+disk(b-vec2(.732,-.145),.015)+disk(b-vec2(.567,-.16),.013);
       col=mix(col,vec3(1.,1.,.865),marks);
       // A curved closed smile that opens around the syllable envelope.
       float width=.144+.025*joy-.015*talk;
       float u=p.x/width;
       float v=y+.173-(.057+.031*joy)*min(1.,u*u);
       float opening=(.118*talk+.039*joy)*max(0.,1.-u*u);
       float d=length(vec2(max(0.,abs(p.x)-width),max(0.,max(v,-v-opening))));
       vec3 lip=mix(vec3(.19,.065,.115),vec3(1.,.38,.41),disk(vec2(p.x,v+opening+.054),.082)*smoothstep(.015,.08,opening));
       col=mix(col,lip,1.-smoothstep(.015,.025,d));
     }
   }
   float glow=.5+.5*sin(p.y*18.+sin(6.*p.x+time*1.3)+sin(7.*p.z+time));
   col*=vec3(.815,.774,.736)+.235*key+.05*glow*max(n.y,0.);
   col+=vec3(.06,.16,.22)*max(-n.y,0.)+vec3(.46,.8,1.)*edge*.6;
   col+=vec3(1.,1.,.79)*.26*pow(max(dot(n,normalize(l+e)),0.),36.);
 }
 gl_FragColor=vec4(mix(col,vec3(.08,.52,.65),shade),1.);
}`

// A curved, fluted fan with a soft scalloped margin. Local Y is the growth axis.
function fan(width: number, height: number, lobes: number, bend: number) {
  const geo = new T.PlaneGeometry(1, 1, 32, 12),
    { position: v, uv } = geo.attributes
  for (let i = 0; i < v.count; i++) {
    const s = uv.getX(i) * 2 - 1,
      h = uv.getY(i)
    const angle = s * 1.13,
      extent = 1 - 0.12 * s * s + 0.058 * cos(lobes * PI * s)
    v.setXYZ(
      i,
      width * (0.09 * s + h * sin(angle) * extent) + bend * h * h,
      height * h * (0.45 + 0.55 * cos(angle)) * extent,
      0.09 * (1 - s * s) * h,
    )
  }
  geo.computeVertexNormals()
  return geo
}
export class Pip {
  root = new T.Group()
  private body = new T.Group()
  private tail = new T.Group()
  private eyes: T.Group[] = []
  private fins: T.Mesh[] = []
  private crest: T.Mesh[] = []
  private u = {
    time: { value: 0 },
    beat: { value: 0 },
    strength: { value: 0.1 },
    talk: { value: 0 },
    joy: { value: 0 },
    shade: { value: 0 },
    gaze: { value: new T.Vector2() },
  }
  depth(metres: number) {
    this.u.shade.value = Math.min(0.24, Math.max(0, metres - 1) * 0.061)
  }
  private mood = 'idle'
  private age = 10
  private blink = 2.4
  private blinkTime = 0
  private nextWink = false
  private phase = 0
  constructor() {
    const mat = (part: number) =>
      new T.ShaderMaterial({
        uniforms: { ...this.u, part: { value: part } },
        vertexShader: vertex,
        fragmentShader: fragment,
        side: part === 2 ? T.DoubleSide : T.FrontSide,
      })
    const skin = mat(0),
      eye = mat(1),
      silk = mat(2)
    this.root.add(this.body)
    const g = new T.SphereGeometry(1, 64, 44),
      v = g.attributes.position
    for (let i = 0; i < v.count; i++) {
      const k = Math.max(0, -v.getZ(i)),
        n = 1 - 0.64 * k * k
      v.setXYZ(i, v.getX(i) * 0.88 * n, v.getY(i) * 0.83 * n, v.getZ(i) * (1 + 0.34 * k * k))
    }
    g.computeVertexNormals()
    this.body.add(new T.Mesh(g, skin))
    const orb = new T.SphereGeometry(1, 40, 30)
    for (const sign of [-1, 1]) {
      const pivot = new T.Group()
      pivot.position.set(sign * 0.362, 0.124, 0.881)
      pivot.rotation.y = sign * 0.34
      pivot.rotation.x = -0.127
      const eyeball = new T.Mesh(orb, eye)
      eyeball.scale.set(0.257, 0.279, 0.147)
      pivot.add(eyeball)
      this.body.add(pivot)
      this.eyes.push(pivot)
      const wing = new T.Mesh(fan(0.315, 0.59, 2, 0.043 * sign), silk)
      wing.position.set(0.735 * sign, -0.09, -0.014)
      wing.rotation.order = 'ZYX'
      this.body.add(wing)
      this.fins.push(wing)
    }
    this.body.add(this.tail)
    this.tail.position.z = -1.07
    for (const s of [-1, 1]) {
      const sail = new T.Mesh(fan(0.415, 0.88, 1, 0.145 * s), silk)
      sail.rotation.set(s * 0.155, PI / 2, -PI / 2 + s * 0.52, 'YZX')
      this.tail.add(sail)
    }
    for (const [scale, y, z] of [
      [1, 0.644, 0.18],
      [0.72, 0.6, -0.29],
      [0.44, 0.34, -0.72],
    ]) {
      const fin = new T.Mesh(fan(0.43 * scale, 0.456 * scale, 1, 0.173 * scale), silk)
      fin.position.set(0, y, z)
      fin.rotation.order = 'ZYX'
      fin.rotation.y = 1.04
      fin.rotation.z = -0.21
      this.crest.push(fin)
      this.body.add(fin)
    }
  }
  react(mood: 'delight' | 'wink' | 'twirl' | 'look') {
    this.mood = mood
    this.age = 0
    if (mood === 'wink') {
      this.blink = 0
      this.nextWink = true
    }
  }
  animate(
    dt: number,
    t: number,
    speed: number,
    mouth: number,
    lookX: number,
    lookY: number,
    reduced = false,
  ) {
    const u = this.u
    this.age += dt
    this.blink -= dt
    if (this.blink <= 0) {
      this.blinkTime = this.nextWink ? 0.4 : 0.21
      this.blink = 2.8 + 1.7 * Math.abs(sin(t * 3))
    }
    const length = this.nextWink ? 0.4 : 0.21
    const lid = Math.sin((PI * this.blinkTime) / length)
    this.blinkTime = Math.max(0, this.blinkTime - dt)
    this.eyes.forEach((e, i) => (e.scale.y = 1 - (this.nextWink && i === 0 ? 0 : 0.97 * lid)))
    if (!this.blinkTime) this.nextWink = false
    const a = Math.min(this.age / 1.32, 1),
      jump = Math.sin(a * PI),
      joy = this.mood === 'look' ? 0 : jump
    u.time.value = t
    u.joy.value = joy
    u.talk.value += (mouth - u.talk.value) * (1 - Math.exp(-32 * dt))
    u.gaze.value.set(0.12 * lookX, 0.11 * lookY)
    this.phase += dt * (4 + speed * 4 + joy * 5)
    const f = this.phase,
      scale = reduced ? 0.25 : 1
    u.beat.value = f
    u.strength.value = (0.065 + 0.055 * speed) * scale
    this.body.position.y = scale * (0.041 * sin(t * 2.1) + 0.16 * joy + 0.018 * mouth)
    this.body.rotation.set(
      scale * (0.051 * sin(f * 0.54) - jump * 0.14),
      scale * (0.074 * sin(f) + 0.16 * sin(t * 1.35)),
      scale * (0.063 * sin(t * 2.1) + (this.mood === 'look' ? 0.31 : 0) * jump) +
        (this.mood === 'twirl' && !reduced ? 2 * PI * a * a * (3 - 2 * a) : 0),
      'YXZ',
    )
    this.tail.rotation.y = 0.52 * sin(f - 0.65) * scale
    this.crest.forEach((m, i) => (m.rotation.x = scale * 0.099 * sin(f - i * 0.7)))
    this.fins.forEach((wing, i) => {
      const sign = i * 2 - 1
      wing.rotation.z = sign * (-1.77 + 0.32 * scale * sin(f + 0.43 * i) + 0.43 * joy)
      wing.rotation.x = -0.52 + 0.36 * scale * cos(f) + 0.14 * joy
    })
  }
}
