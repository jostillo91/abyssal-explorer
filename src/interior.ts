import { deck } from './deck.ts'
import { derelict } from './derelict.ts'
import { isWing, atWing, wingNames, hatchPoints, wings, type Wing } from './voyage.ts'
import * as T from 'three'
import { hub } from './network.ts'
import { passage } from './extensions.ts'
import type { Run, Decor } from './progression.ts'
import { cabin } from './cabin.ts'
import { clamp, cos, sin, clock, V } from './ocean.ts'
import { podPoint, type Expedition } from './expedition.ts'
import { note } from './audio.ts'

export type Room = Wing | 'deck' | 'relay' | 'pod' | 'lab' | 'refuge' | 'sub' | 'dock' | 'passage'
export const roomName = {
  ...wingNames,
  deck: 'Albatross',
  dock: 'Dock control',
  relay: 'Listening post',
  passage: 'Glass corridor',
  pod: 'Escape pod',
  lab: 'Observation lab',
  refuge: 'Air shelter',
  sub: 'Petrel cabin',
}
export type Door = { kind: Room; index: number; to?: number }
export function styleFor(r: Run, d: Door): Decor {
  if (d.kind === 'deck') return r.deckDecor
  if (isWing(d.kind)) return { theme: r.caldera > wings.indexOf(d.kind) ? 1 : 0, display: 0 }
  if (d.kind === 'pod') return r.podDecor
  if (d.kind === 'sub') return r.subDecor
  if (d.kind === 'passage') return { theme: 0, display: 0 }
  return (r.structures[d.index].decor ??= { theme: 0, display: 0 })
}
export function doorAt(e: Expedition): Door | undefined {
  if (e.building) return
  if (e.r.flagship) return { kind: 'deck', index: -1 }
  if (e.r.aboard) return { kind: 'sub', index: -1 }
  const w = atWing(e.pos)
  if (w) return { kind: w, index: -1 }
  if (e.shelf.boardable()) return { kind: 'deck', index: -1 }
  let nearest: Door | undefined = e.pos.distanceTo(podPoint) < 6.75 ? { kind: 'pod', index: -1 } : undefined
  let range = 5.1
  if (nearest) return nearest
  for (const [index, a] of e.r.structures.entries()) {
    if (a.kind !== 'lab' && a.kind !== 'relay' && a.kind !== 'refuge' && a.kind !== 'dock') continue
    const d = Math.hypot(e.pos.x - a.x, e.pos.y - a.y - 1.7, e.pos.z - a.z)
    if (d < range || (a.kind === 'dock' && !nearest && d < 7.4)) {
      nearest = { kind: a.kind, index }
      range = d
    }
  }
  return nearest
}
// The cabin and the ocean use separate depth passes. The observation port is
// open geometry over a live ocean view, with no static background plane.
const panelShader = (lit: boolean) =>
  new T.ShaderMaterial({
    name: lit ? 'GLOW' : 'CABIN',
    side: T.DoubleSide,
    vertexColors: true,
    uniforms: { tm: clock, tint: { value: new T.Color('white') }, lit: { value: lit ? 1 : 0 } },
    vertexShader: `
 varying vec3 p,n,c;
 void main(){
  p=position;n=normal;c=sqrt(color.rgb);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
    fragmentShader: `
 varying vec3 p,n,c;
 uniform float lit,tm;
 void main(){
  vec3 v=normalize(cameraPosition-p);
  vec3 N=normalize(n);if(dot(N,v)<0.)N=-N;
  vec3 L=normalize(vec3(0.,3.,clamp(p.z,-9.,9.))-p);
  vec3 W=normalize(vec3(0.,1.8,-3.2)-p);
  float sky=max(dot(W,N),0.);
  float spec=pow(max(dot(normalize(L+v),N),0.),44.);
  float t=max(0.,dot(N,L));
  float rim=pow(1.-clamp(dot(v,N),0.,1.),3.);
  float ao=smoothstep(0.,.35,min(2.51-abs(p.x),min(abs(3.01-abs(p.z)),p.y+.03)));
  vec3 col=c*(vec3(.40,.47,.56)+vec3(.68,.58,.45)*t+vec3(.06,.26,.36)*sky);
  col*=.74+.26*ao;
  col+=vec3(.28,.32,.34)*spec+vec3(.10,.18,.26)*rim;
  float gold=exp(-3.5*abs(abs(p.x)-1.6)-4.*abs(p.y-2.42));
  col+=vec3(.41,.18,.04)*gold;
  if(lit>.5)col=c*(1.13+.055*sin(2.*tm+11.*p.x));
  gl_FragColor=vec4(col,1.);
 }`,
  })
export class Interior {
  scene = new T.Scene()
  camera = new T.PerspectiveCamera(70, 1, 0.032, 32)
  walk = this.camera.position
  rooms = new Map<Room, T.Group>()
  door?: Door
  outsideYaw = 0
  outsidePitch = 0
  stride = 0
  get active() {
    return !!this.door
  }
  get name() {
    return this.door ? roomName[this.door.kind] : ''
  }
  get kind() {
    return this.door?.kind
  }
  private display(kind: Room, decor: Decor = { theme: 0, display: 0 }) {
    let group = this.rooms.get(kind)
    const tag = decor.theme * 10 + decor.display
    if (!group || group.userData.tag !== tag) {
      group?.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose()
          o.material.dispose()
        }
      })
      group =
        kind === 'deck'
          ? deck(decor.theme, decor.display)
          : isWing(kind)
            ? derelict(kind, !!decor.theme)
            : kind === 'passage'
              ? passage()
              : cabin(kind, decor.theme, decor.display)
      group.userData.tag = tag
      group.traverse((o) => {
        if (o instanceof T.Mesh) {
          const lit = o.material.name === 'glow'
          o.material.dispose()
          o.material = panelShader(lit)
        }
      })
      this.rooms.set(kind, group)
    }
    if (this.scene.children[0] !== group) {
      this.scene.clear()
      this.scene.add(group)
    }
  }
  applyDecor(r: Run) {
    if (this.door) this.display(this.door.kind, styleFor(r, this.door))
  }
  helm(aspect: number, speed: number, t: number, decor?: Decor, large = false) {
    this.display(large ? 'deck' : 'sub', decor)
    this.camera.aspect = aspect
    this.camera.fov = 58
    this.camera.updateProjectionMatrix()
    this.camera.rotation.set(-0.035, 0, 0, 'YXZ')
    this.walk.set(
      0.014 * sin(t * 1.37),
      1.86 + 0.009 * sin(t * 1.7),
      (large ? -9.04 : -1.53) + speed * 0.0025,
    )
    this.camera.updateMatrixWorld()
  }
  enter(door: Door, yaw: number, pitch: number, decor?: Decor) {
    this.display(door.kind, decor)
    this.door = door
    this.outsideYaw = yaw
    this.outsidePitch = pitch
    this.walk.set(
      0,
      1.52,
      door.kind === 'deck' ? 3.8 : isWing(door.kind) ? 4 : door.kind === 'passage' ? 3.9 : 1.27,
    )
    this.stride = 0
  }
  leave() {
    this.door = undefined
  }
  move(yaw: number, pitch: number, side: number, fwd: number, dt: number) {
    const v = this.walk
    const speed = (dt * 2.25) / Math.max(1, Math.hypot(side, fwd))
    const x = v.x,
      z = v.z
    const tube = this.kind === 'passage',
      large = this.kind === 'deck',
      wing = isWing(this.kind),
      width = large ? 1.38 : wing ? 2.04 : tube ? 0.96 : 1.51
    v.x = clamp(x + speed * (cos(yaw) * side - sin(yaw) * fwd), -width, width)
    v.z = clamp(
      z - speed * (sin(yaw) * side + cos(yaw) * fwd),
      large ? -9.17 : wing ? -4.3 : tube ? -4.25 : -1.64,
      large ? 9.17 : wing ? 4.35 : tube ? 4.25 : 1.87,
    )
    const old = this.stride
    this.stride += Math.hypot(v.x - x, v.z - z)
    if (Math.floor(this.stride / 0.83) > Math.floor(old / 0.83)) note(105, 51, 0.11, 0.04)
    v.y = 1.52 + 0.024 * sin(this.stride * 7.57)
    this.camera.rotation.set(pitch, yaw, 0, 'YXZ')
    this.camera.updateMatrixWorld()
  }
  station(yaw: number) {
    const { x, z } = this.walk
    if (this.kind === 'deck') {
      if (z < -7.1) return 'Take helm'
      if (z > 7.4) return 'Engine room'
      if (Math.abs(z - 4) < 1.9) {
        if (x < -0.44 || sin(yaw) > 0.68) return 'Hydroponics'
        if (x > 0.44 || sin(yaw) < -0.68) return 'Leave Albatross'
      }
      if (Math.abs(z + 4) < 1.9) {
        if (x < -0.44 || sin(yaw) > 0.68) return 'Mineral refinery'
        if (x > 0.44 || sin(yaw) < -0.68) return 'Navigation chart'
      }
      return ''
    }
    if (isWing(this.kind)) {
      if (z < -2.9 && Math.abs(x) < 1.8) return 'Access console'
      if (z > 3 && cos(yaw) < -0.5) return 'Exit hatch'
      return ''
    }
    if (this.kind === 'passage')
      return z < -2.55 ? 'Enter next room' : z > 2.55 && cos(yaw) < -0.2 ? 'Go back' : ''
    if (z > 0.64 && cos(yaw) < -0.55) return 'Exit hatch'
    if (z < -0.48 && cos(yaw) > 0.52)
      return this.kind === 'dock' ? 'Launch Petrel' : this.kind === 'sub' ? 'Take helm' : 'Navigation chart'
    if (x < -0.48 && sin(yaw) > 0.45) return 'Supplies'
    if (x > 0.48 && sin(yaw) < -0.45) {
      switch (this.kind) {
        case 'relay':
          return 'Transit network'
        case 'dock':
          return 'Service dock'
        case 'lab':
          return 'Harvest garden'
        case 'pod':
          return 'Rest and resupply'
        case 'sub':
          return 'Acoustic survey'
        case 'refuge':
          return 'Medical station'
      }
    }
    return ''
  }
  // Keep the saved dive position outside, even while walking.
  view(e: Expedition, ocean: T.PerspectiveCamera) {
    const d = this.door!
    this.camera.aspect = ocean.aspect
    this.camera.fov = ocean.fov
    this.camera.updateProjectionMatrix()
    const m = e.r.structures[d.index]
    if (isWing(d.kind)) {
      ocean.position.copy(hatchPoints[wings.indexOf(d.kind)])
      ocean.position.z -= d.kind === 'archive' ? 12 : 8
    }
    if (d.kind === 'pod') ocean.position.set(0, -3.4, 18)
    if (m) ocean.position.set(m.x, m.y + 1.95, m.z)
    if (d.kind === 'passage' && d.to !== undefined) {
      const end = hub(e.r.structures[d.to]),
        start = hub(m)
      const direction = end.clone().sub(start)
      const angle = Math.atan2(-direction.x, -direction.z)
      ocean.position.lerpVectors(start, end, clamp(0.5 - this.walk.z * 0.041))
      ocean.position.x += this.walk.x * cos(angle)
      ocean.position.z -= this.walk.x * sin(angle)
      ocean.rotation.set(this.camera.rotation.x, this.camera.rotation.y + angle, 0, 'YXZ')
      ocean.updateMatrixWorld()
      const shell = e.grid.links.find(
        (l) => (l.a === d.index && l.b === d.to) || (l.b === d.index && l.a === d.to),
      )?.model
      if (shell) shell.visible = false
      return shell || null
    }
    if (d.kind === 'dock') {
      ocean.position.set(m.x, m.y + 3.3, m.z + (e.r.docked === d.index ? 5.6 : -3.65))
    }
    const angle = d.kind === 'sub' || d.kind === 'deck' ? this.outsideYaw : 0
    ocean.position.add(
      new V(
        this.walk.x * 0.62,
        this.walk.y - 1.52,
        this.walk.z * (d.kind === 'deck' ? 1 : 0.62),
      ).applyAxisAngle(new V(0, 1, 0), angle),
    )
    ocean.rotation.set(this.camera.rotation.x, this.camera.rotation.y + angle, 0, 'YXZ')
    ocean.updateMatrixWorld()
    const shell = isWing(d.kind)
      ? e.shelf.base || null
      : d.kind === 'pod'
        ? e.buoy
        : m
          ? e.modules[d.index]
          : null
    if (shell) shell.visible = false
    return shell
  }
}
