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
globalThis.window = { AudioContext: AudioMock, setTimeout }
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

// Exercise real playback scheduling with a deterministic Web Audio clock.
const { voiceChannel } = await import('../src/audio.ts')
const { clips, lines, breaksFor } = await import('../src/reefVoice.ts')
const { trails } = await import('../src/trails.ts')
const { Little } = await import('../src/little.ts')
const prompts = Object.values(trails)
  .flat()
  .map((stop) => stop.line)
assert.equal(new Set(prompts).size, 11)
for (const id of prompts) {
  assert(id.startsWith('trail'))
  assert(lines[id])
  const data = Buffer.from(clips[id], 'base64')
  assert.equal(data.subarray(0, 3).toString(), 'ID3')
  assert(breaksFor(id).every((t) => t > 0 && t < data.length / 10000))
}
startAudio(0.27)
const started = [],
  stops = []
context.decodeAudioData = async () => ({
  duration: 5,
  sampleRate: 1000,
  getChannelData: () => new Float32Array(5000),
})
context.createBufferSource = () => ({
  ...node(),
  start(t) {
    started.push(t)
  },
  stop(t) {
    stops.push(t)
  },
})
const voice = voiceChannel()
await voice.play('trailEyes', clips.trailEyes, () => {}, 0.075, undefined, breaksFor('trailEyes'))
context.currentTime = 1.02
voice.finishPhrase()
voice.finishPhrase()
assert.deepEqual(stops, [0.075 + 2.58]) // Never split “a rock, or an octopus?”
voice.stop()
let completed = 0,
  completeFetch
globalThis.fetch = () =>
  new Promise((resolve) => {
    completeFetch = () => resolve(new Response(Buffer.from(clips.trailHome, 'base64')))
  })
const slow = voice.play('trailHome', 'https://example.invalid/delayed', () => {
  completed++
})
voice.finishPhrase()
await Promise.resolve()
assert.equal(completed, 1)
completeFetch()
await slow
assert.equal(started.length, 1)
assert.equal(completed, 1)
const heard = [],
  ends = []
const output = {}
const game = Object.assign(Object.create(Little.prototype), {
  mode: 'play',
  active: true,
  ocean: true,
  caption: true,
  progress: { next: 'clown' },
  root: { style: { removeProperty() {} }, querySelector: () => output },
  get: () => null,
  voice: {
    stop() {},
    finishPhrase() {},
    play(id, data, end) {
      heard.push(id)
      ends.push(end)
    },
  },
})
game.respond('questManta')
game.respond('questTry')
game.respond('winManta')
game.leavePrompt()
game.respond('trailEyes')
ends.shift()(true)
assert.equal(output.textContent, lines.winManta)
ends.shift()(true)
assert.deepEqual(heard, ['questManta', 'winManta', 'trailEyes'])
game.respond('questTry')
game.leavePrompt()
ends.shift()(true)
assert.equal(game.speaking, undefined)
assert.equal(heard.length, 3)
game.stop()
console.log(
  'Pip • 11 distinct trail cues, sentence boundaries, delayed downloads, reward timing and stale hints passed',
)
