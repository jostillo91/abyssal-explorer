import * as T from 'three'
import { Batch } from './world.ts'
import { V, cos, sin, tau, pi, smooth, surface, clock, common } from './ocean.ts'

const ink = new T.Color(0x333454),
  periwinkle = new T.Color(0x725cde),
  cyan = new T.Color(0x50ddfc),
  pearl = new T.Color(0xf6ffef),
  gold = new T.Color(0xffba62),
  coral = new T.Color(0xff6553),
  lilac = new T.Color(0xeab9ff),
  petrol = new T.Color(0x085276),
  brass = new T.Color(0xb4682b)

function bead(b: Batch, p: T.Vector3, w: number, h: number, c: T.Color, n = 6, rows = 4) {
  b.grid(n, rows, (u, v) => {
    const r = w * sin(pi * v)
    b.point(p.x + r * cos(u * tau), p.y - h * cos(pi * v), p.z + r * sin(u * tau), c, 0.31 + 0.85 * v)
  })
}

// Wrap a thin round strand around an arbitrary spine.
function filament(
  b: Batch,
  segments: number,
  sides: number,
  spine: (v: number) => T.Vector3,
  radius: (v: number) => number,
  color: (v: number) => T.Color,
) {
  const pts = Array.from({ length: segments + 1 }, (_, i) => spine(i / segments))
  let right = new V(1, 0, 0),
    up = new V()
  b.grid(sides, segments, (u, v, i, j) => {
    if (!i) {
      const dir = pts[Math.min(j + 1, segments)]
        .clone()
        .sub(pts[Math.max(j - 1, 0)])
        .normalize()
      if (Math.abs(dir.dot(right)) > 0.998)
        right.set(0, Math.abs(dir.y) < 0.9 ? 1 : 0, Math.abs(dir.y) < 0.9 ? 0 : 1)
      up.crossVectors(dir, right).normalize()
      right.crossVectors(up, dir).normalize()
    }
    const p = pts[j]
      .clone()
      .addScaledVector(right, radius(v) * cos(u * tau))
      .addScaledVector(up, radius(v) * sin(u * tau))
    b.point(p.x, p.y, p.z, color(v), 0.83 + 0.17 * cos(u * tau))
  })
}

// A thin ridged glass membrane. UVs run along the six veins, spiralling
// as the crown unfurls. Their travelling pulse stays in phase on both faces.
const glass = surface('GLOW', true, new T.Color(0xffffff), 0.72)
glass.forceSinglePass = true
glass.vertexShader = `
 varying vec3 pos, N, dye;
 varying vec2 st;
 void main(){
  pos=(modelMatrix*vec4(position,1.)).xyz;
  N=mat3(modelMatrix)*normal;
  dye=sqrt(max(color,vec3(0.)));
  st=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
 }`
glass.fragmentShader =
  common +
  `
 varying vec3 pos, N,dye;
 varying vec2 st;
 void main(){
  vec3 rd=pos-cameraPosition;
  float d=max(length(rd),.001);
  rd/=d;
  float rim=pow(max(0.,1.-abs(dot(rd,normalize(N)))),2.);
  float rib=.5+.5*cos(st.x*37.6991);
  float vein=pow(rib,9.);
  float lace=pow(.5+.5*cos(150.7964*st.x+1.5*sin(st.y*33.)),7.);
  float flash=pow(.5+.5*cos(st.y*17.-tm*1.7+pos.x*.25),5.);
  float edge=smoothstep(.967,.998,st.y);
  vec3 radiance=dye*(.57+.32*rim+.25*flash+.27*rib)
    +vec3(.22,.57,.73)*(vein*(.2+.7*flash)+rim*.6+.14*lace)
    +edge*vec3(.67,.5,.38);
  float alpha=clamp(.41+.29*rim+.23*vein+.12*flash+edge+.6*(1.-smoothstep(.36,.8,st.y)),0.,1.);
  gl_FragColor=vec4(mix(1.26*radiance*exp(-d*vec3(.01,.004,.002)),water(rd,d),haze(.85*d)),alpha);
 }`

// Floating spore halos, drawn together in one small additive pass.
const spores = new T.ShaderMaterial({
  uniforms: { tm: clock },
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  vertexShader: `
  uniform float tm;
  varying float glow;
  void main(){
   float s=float(gl_VertexID)*8.23+modelMatrix[3].x;
   vec3 p=position+.23*vec3(cos(tm*.72+s),sin(tm*.53+s),sin(tm*.43+s));
   vec4 mv=modelViewMatrix*vec4(p,1.);
   glow=(.46+.34*sin(1.36*tm+s))*(1.-smoothstep(8.,28.,-mv.z));
   gl_Position=projectionMatrix*mv;
   gl_PointSize=clamp((60.+42.*cos(s))/max(.5,-mv.z),2.,40.);
  }`,
  fragmentShader: `
  varying float glow;
  void main(){
   vec2 uv=gl_PointCoord*2.-1.;
   float a=max(0.,1.-dot(uv,uv));
   gl_FragColor=vec4(vec3(.94,.57,.31),glow*(.32*a*a+1.85*pow(a,23.)));
  }`,
})

export function nocturne(seed: number): T.Group {
  const group = new T.Group(),
    rock = new Batch(),
    luminous = new Batch(),
    membrane = new Batch(),
    leaves = new Batch()
  const motes: number[] = []
  let state = Math.floor(seed * 2129 + 11137)
  const rnd = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296
  const phase = tau * rnd()
  // A low basalt hummock with irregular tilted hexagonal pillars and mineral seams.
  for (let i = 0; i < 20; i++) {
    const a = i * 2.4 + phase,
      r = 0.79 * Math.sqrt(i),
      h = 1.36 - 0.34 * r + 0.47 * rnd(),
      w = 1.3 - 0.25 * r + 0.23 * rnd()
    const x = r * cos(a),
      z = r * sin(a)
    rock.grid(7, 5, (u, v, j, k) => {
      const m = w * (0.91 + 0.1 * sin(a + u * tau * 3)) * [0.87, 1, 0.94, 0.86, 0.66, 0.002][k]
      const b = u * tau + a
      rock.point(
        x + m * cos(b) + 0.18 * v,
        [-2, -0.2, h * 0.6, h * 0.89, h, h][k] + 0.15 * m * sin(b),
        z + m * sin(b),
        ink,
        0.7 + 0.5 * v + 0.3 * rnd(),
      )
    })
  }
  for (let k = 0; k < 4; k++) {
    const a = phase + k * 2.0944,
      dx = cos(a),
      dz = sin(a),
      scale = [1, 0.82, 0.71, 0.59][k] * (0.96 + 0.08 * rnd())
    const h = 8.65 * scale,
      spread = k ? 2.65 + 0.44 * rnd() : 0.36
    const start = k ? 1.04 : 0.08,
      tilt = k ? 0.44 : 0.22,
      tint = k % 2 ? cyan : lilac
    const center = (v: number) => {
      const s = start + (spread - start) * v + 0.22 * sin(v * tau)
      const bow = 0.45 * sin(v * 5.2)
      return new V(dx * s - dz * bow, h * v, dz * s + dx * bow)
    }
    const spiral = (u: number, t: number) => {
      const b = tau * u + a + t * 2.52,
        flute = cos(6 * tau * u)
      const width =
        0.2 +
        0.31 * Math.exp(-12 * t) +
        1.27 * smooth(0.49, 1, t) ** 2 +
        0.23 * Math.exp(-((t - 0.74) ** 2) * 94)
      const r = scale * width * (1 + 0.1 * flute + 0.075 * sin(b * 3 + t))
      const p = center(t)
      p.x += r * cos(b)
      p.z += r * sin(b)
      p.y += r * (0.13 * flute - tilt * cos(b - a) + 0.07 * sin(b * 3))
      return p
    }
    const profile = [0, 0.13, 0.26, 0.39, 0.5, 0.59, 0.67, 0.73, 0.78, 0.83, 0.885, 0.935, 0.974, 0.992, 1]
    membrane.grid(
      24,
      profile.length - 1,
      (u, v, i, j) => {
        const t = profile[j],
          p = spiral(u, t)
        const color = petrol
          .clone()
          .lerp(periwinkle, smooth(0.26, 0.76, t))
          .lerp(tint, smooth(0.76, 1, t))
        membrane.point(p.x, p.y, p.z, color, 0.27 + 0.59 * t, u)
        membrane.uv[membrane.uv.length - 1] = t
      },
      false,
    )
    // Long filaments curl out from the throat, carrying warm seed pearls.
    for (let i = 0; i < 5; i++) {
      const theta = a + (i * tau) / 5,
        lift = scale * (0.54 + 1.12 * rnd())
      const stalk = (v: number) => {
        const p = center(0.76 + 0.24 * v),
          b = theta + 0.96 * v,
          r = scale * (0.11 + 0.57 * v ** 1.8)
        p.y += lift * v
        return p.add(new V(r * cos(b), 0, r * sin(b)))
      }
      filament(
        luminous,
        7,
        4,
        stalk,
        (v) => scale * (0.052 - 0.028 * v),
        (v) => coral.clone().lerp(gold, v),
      )
      const p = stalk(1)
      bead(luminous, p, 0.104 * scale, 0.196 * scale, gold)
      bead(luminous, p.clone().add(new V(0, 0.14 * scale, 0)), 0.064 * scale, 0.082 * scale, pearl, 5, 3)
      for (let j = 0; j < 4; j++)
        motes.push(p.x + rnd() * 2 - 1, p.y + rnd() * 0.92 - 0.49, p.z + rnd() * 2 - 1)
    }
    // Ribbons tipped with a drop of light hang below each curled lip.
    for (let j = 0; j < 6; j++) {
      const p = spiral(j / 6, 1),
        length = (1 + 2 * rnd()) * scale
      const tail = (v: number) =>
        p.clone().add(new V(0.22 * sin(5 * v + j) - 0.22 * sin(j), -length * v, 0.29 * sin(4 * v)))
      filament(
        luminous,
        6,
        3,
        tail,
        (v) => 0.026 - 0.012 * v,
        (v) => periwinkle.clone().lerp(cyan, v).multiplyScalar(0.39),
      )
      bead(luminous, tail(1), 0.055, 0.102, cyan, 4, 3)
    }
    // A spiralling skirt of folded leaves shelters the stem.
    for (let i = 0; i < 9; i++) {
      const t = 0.12 + i * 0.041,
        p = center(t),
        b = i * 2.4 + a,
        len = scale * (1.49 + rnd())
      leaves.grid(
        2,
        7,
        (u, v, j) => {
          const angle = b + 0.91 * v,
            side = (u - 0.5) * 0.6 * sin(v * pi),
            r = len * v * 0.53 + 0.18 * sin(v * tau) + 0.08
          leaves.point(
            p.x + r * cos(angle) + side * sin(angle),
            p.y + len * v - 0.71 * Math.abs(side),
            p.z + r * sin(angle) - side * cos(angle),
            petrol.clone().lerp(i % 2 ? periwinkle : cyan, v * v),
            (j === 1 ? 1 : 0.45) * (0.24 + 0.71 * v),
            v,
          )
        },
        false,
      )
    }
  }
  // Colonies of soft corals grow at the edge of the basalt.
  for (let i = 0; i < 6; i++) {
    const a = phase + (tau * i) / 6,
      r = 3.36 + 0.43 * rnd(),
      x = r * cos(a),
      z = r * sin(a),
      h = 0.9 + rnd() * 0.88
    for (let j = 0; j < 7; j++) {
      const b = (j * tau) / 7 + a,
        len = h * (0.65 + 0.46 * rnd())
      const point = (v: number) => {
        const m = 0.07 + 0.38 * v + 0.105 * sin(v * tau + j)
        return new V(x + m * cos(b), -0.19 + len * v, z + m * sin(b))
      }
      filament(
        luminous,
        4,
        4,
        point,
        (v) => 0.116 - 0.075 * v,
        (v) =>
          petrol
            .clone()
            .lerp(i % 2 ? coral : lilac, v ** 4)
            .multiplyScalar(0.24 + 0.48 * v),
      )
      bead(luminous, point(1), 0.079, 0.118, i % 2 ? gold : cyan, 4, 3)
    }
  }
  const trumpets = membrane.mesh('GLOW')
  trumpets.material = glass
  const dust = new T.BufferGeometry()
  dust.setAttribute('position', new T.Float32BufferAttribute(motes, 3))
  dust.computeBoundingSphere()
  group.add(
    rock.mesh('STONE'),
    leaves.mesh('SWAY'),
    luminous.mesh('GLOW'),
    trumpets,
    new T.Points(dust, spores),
  )
  return group
}

export function resonator(): T.Group {
  const root = new T.Group(),
    stone = new Batch(),
    tracery = new Batch(),
    orbits = new T.Group(),
    dial = new Batch()
  const levels = [
    [-0.96, 1.19],
    [0.05, 1.2],
    [0.12, 1.08],
    [0.19, 1.06],
    [0.22, 0.92],
    [0.47, 0.81],
    [0.64, 0.76],
    [0.78, 0.53],
    [0.89, 0.48],
    [1.08, 0.77],
    [1.13, 0.78],
    [1.18, 0.048],
  ]
  stone.grid(32, levels.length - 1, (u, v, i, j) => {
    const [y, r] = levels[j]
    stone.point(r * cos(tau * u), y, r * sin(tau * u), i % 4 ? ink : petrol, 0.75 + 0.52 * v)
  })
  for (const [y, r] of [
    [0.14, 1.087],
    [0.26, 0.925],
    [0.74, 0.607],
    [1.1, 0.79],
    [1.19, 0.57],
  ]) {
    filament(
      tracery,
      32,
      4,
      (v) => new V(r * cos(tau * v), y, r * sin(tau * v)),
      () => 0.026,
      () => gold,
    )
  }
  for (let j = 0; j < 12; j++) {
    const a = (j * pi) / 6
    for (const side of [-1, 1]) {
      filament(
        tracery,
        9,
        4,
        (v) => {
          const b = a + side * (0.25 * sin(v * pi)),
            r = 0.94 - 0.24 * v
          return new V(r * cos(b), 0.24 + 0.73 * v, r * sin(b))
        },
        () => 0.021,
        () => brass,
      )
    }
    bead(tracery, new V(0.839 * cos(a), 0.502, 0.839 * sin(a)), 0.047, 0.091, cyan)
  }
  const center = new V(0, 2.46, 0)
  orbits.name = 'orbits'
  orbits.position.copy(center)
  for (const side of [-1, 1]) {
    filament(
      tracery,
      22,
      6,
      (v) => new V(side * (0.42 + 1.084 * sin(v * pi * 0.55)), 0.47 + 2.54 * v, -0.15 * sin(pi * v)),
      (v) => 0.13 - 0.083 * v,
      () => brass,
    )
    bead(tracery, new V(side * 1.49, 3.06, 0), 0.083, 0.192, gold)
  }
  for (let j = 0; j < 3; j++) {
    const plane = new T.Euler(0.16 + j * 0.74, j * 0.8, 0.13)
    const r = 1.31 - 0.241 * j
    const axis = (v: number, rad = r, w = 0) =>
      new V(rad * cos(tau * v), rad * sin(tau * v), w).applyEuler(plane)
    filament(
      dial,
      56,
      6,
      (v) => axis(v),
      () => (j ? 0.023 : 0.043),
      () => (j === 1 ? cyan : gold),
    )
    if (j === 0) {
      for (const side of [-1, 1])
        filament(
          dial,
          96,
          3,
          (v) => axis(v, r + 0.1 * side * sin(tau * 12 * v), 0.064 * cos(tau * 12 * v)),
          () => 0.013,
          () => brass,
        )
    }
    for (let i = 0; i < 12; i++)
      bead(dial, axis(i / 12), i % 3 ? 0.048 : 0.091, i % 3 ? 0.048 : 0.091, j === 0 ? cyan : pearl, 5, 3)
  }
  dial.grid(28, 18, (u, v) => {
    const a = tau * u,
      h = v * pi,
      r = 0.59 * sin(h)
    const sheen = 0.5 + 0.5 * cos(27 * h + 4 * sin(a * 3 + v * 5) * sin(h))
    dial.point(
      r * cos(a),
      0.59 * cos(h),
      r * sin(a),
      periwinkle
        .clone()
        .lerp(cyan, 0.42 + 0.41 * sheen)
        .lerp(pearl, 0.78 * sin(h) ** 5),
      0.68 + 0.18 * sheen,
    )
  })
  orbits.add(dial.mesh('GLOW'))
  root.add(stone.mesh('ANIMAL'), tracery.mesh('GLOW'), orbits)
  return root
}
