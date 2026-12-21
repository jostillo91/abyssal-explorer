import assert from 'node:assert/strict'
import { startAudio, releaseAudio, note, ambient } from '../src/audio.ts'

// Model WebKit's activation ordering without requiring an audio device in CI.
const events = []
let context
const gain = {
  cancelScheduledValues() {},
  setValueAtTime() {},
  setTargetAtTime() {},
  linearRampToValueAtTime() {},
  exponentialRampToValueAtTime() {},
}
const node = () => ({
  connect(n) {
    return n
  },
  start() {},
  stop() {},
  gain,
  frequency: gain,
})
class AudioMock {
  constructor() {
    events.push('create')
    context = this
    this.state = 'suspended'
    this.sampleRate = 100
    this.currentTime = 0
  }
  resume() {
    events.push('wake')
    this.state = 'running'
    return Promise.resolve()
  }
  suspend() {
    events.push('pause')
    this.state = 'suspended'
    return Promise.resolve()
  }
  createBuffer() {
    return { getChannelData: () => new Float32Array(600) }
  }
  createOscillator = node
  createBufferSource = node
  createGain = node
  createBiquadFilter = node
}
globalThis.window = { AudioContext: AudioMock }
globalThis.AudioContext = AudioMock
let type = 'auto'
const session = {
  get type() {
    return type
  },
  set type(next) {
    events.push(next)
    type = next
  },
}
Object.defineProperty(navigator, 'audioSession', { configurable: true, value: session })
startAudio(0)
assert.deepEqual(events, [])
startAudio(0.27)
assert.deepEqual(events, ['playback', 'create', 'wake'])
startAudio(0.27)
assert.equal(events.length, 3)
context.state = 'interrupted'
startAudio(0.27)
assert.equal(context.state, 'running')
releaseAudio()
assert.equal(type, 'auto')
assert.equal(context.state, 'suspended')
note(220, 440, 0.3)
ambient(2, 0, 0.1)
assert.equal(events.at(-1), 'pause')
startAudio(0.27)
assert.equal(type, 'playback')
assert.equal(context.state, 'running')
startAudio(0)
assert.equal(type, 'auto')
Object.defineProperty(navigator, 'audioSession', {
  configurable: true,
  value: {
    get type() {
      return 'auto'
    },
    set type(v) {
      throw Error('unsupported')
    },
  },
})
startAudio(0.27)
assert.equal(context.state, 'running')
releaseAudio()
delete navigator.audioSession
startAudio(0.27)
assert.equal(context.state, 'running')
console.log(
  'Mobile audio • activation order, mute, interruptions, unsupported and restricted sessions passed',
)
