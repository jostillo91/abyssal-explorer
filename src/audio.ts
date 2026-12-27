let ctx: AudioContext, output: GainNode, flow: GainNode, waterFilter: BiquadFilterNode
// WebKit treats plain Web Audio as ambient on iPhone. Ask for the media
// channel in the initiating gesture, before creating or waking the context.
type MediaNavigator = Navigator & { audioSession?: { type: string } }
let enabled = false
let previousType: string | undefined
function playback(active: boolean) {
  try {
    const session = (navigator as MediaNavigator).audioSession
    if (!session) return
    if (active && session.type !== 'playback') {
      const original = session.type
      session.type = 'playback'
      previousType = original
    } else if (!active && previousType !== undefined) {
      if (session.type === 'playback') session.type = previousType
      previousType = undefined
    }
  } catch {
    // A restricted web view can reject the session change and still play Web Audio.
  }
}

function wake() {
  // Safari can also report "interrupted" after a phone call or app switch.
  if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') void ctx.resume().catch(() => {}) // A later user gesture can retry.
}

export function releaseAudio() {
  enabled = false
  playback(false)
  if (ctx && ctx.state !== 'closed') {
    output.gain.cancelScheduledValues(ctx.currentTime)
    output.gain.setValueAtTime(0, ctx.currentTime)
    void ctx.suspend().catch(() => {})
  }
}

export function startAudio(volume: number) {
  if (!window.AudioContext) return
  if (volume <= 0) {
    releaseAudio()
    return
  }
  enabled = true
  playback(true)
  if (ctx && ctx.state !== 'closed') {
    wake()
    return
  }
  ctx = new AudioContext()
  wake()
  output = ctx.createGain()
  output.gain.value = volume
  output.connect(ctx.destination)
  const buf = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate),
    samples = buf.getChannelData(0)
  let a = 0
  for (let i = 0; i < samples.length; i++) {
    a = 0.982 * a + 0.041 * (Math.random() * 2 - 1)
    samples[i] = a
  }
  const sea = ctx.createBufferSource()
  sea.buffer = buf
  sea.loop = true
  const f = (waterFilter = ctx.createBiquadFilter())
  f.frequency.value = 385
  flow = ctx.createGain()
  flow.gain.value = 0.63
  sea.connect(f).connect(flow).connect(output)
  sea.start()
  for (const hz of [55, 82.41, 110.2, 164.81]) {
    const tone = ctx.createOscillator(),
      level = ctx.createGain(),
      swell = ctx.createOscillator(),
      depth = ctx.createGain()
    tone.frequency.value = hz
    swell.frequency.value = 0.028 + Math.random() * 0.061
    depth.gain.value = 0.016
    level.gain.value = 0.02
    swell.connect(depth).connect(level.gain)
    tone.connect(level).connect(output)
    tone.start()
    swell.start()
  }
}
// Keep spoken cues centered. Short effects follow screen space on stereo devices.
function stereo(source: AudioNode, pan: number) {
  if (!pan || !ctx.createStereoPanner) {
    source.connect(output)
    return
  }
  const speaker = ctx.createStereoPanner()
  speaker.pan.value = Math.max(-0.84, Math.min(0.84, pan))
  source.connect(speaker).connect(output)
}
export function note(hz: number, finish: number, dur: number, volume = 0.09, delay = 0, pan = 0) {
  if (!enabled || !ctx) return
  const o = ctx.createOscillator(),
    g = ctx.createGain(),
    t = ctx.currentTime + delay
  stereo(o.connect(g), pan)
  o.frequency.setValueAtTime(hz, t)
  o.frequency.exponentialRampToValueAtTime(finish, t + dur)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(volume, t + 0.025)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.start(t)
  o.stop(t + dur + 0.02)
}
let next = 0
export function ambient(t: number, speed: number, volume: number, inside = false, depth = 0) {
  if (!enabled || !ctx) return
  output.gain.setTargetAtTime(volume, ctx.currentTime, 0.12)
  const rush = Math.min(1, speed / 5)
  const deep = Math.min(1, Math.max(0, depth / 45))
  waterFilter.frequency.setTargetAtTime(inside ? 190 : 405 - 166 * deep + 345 * rush, ctx.currentTime, 0.23)
  flow.gain.setTargetAtTime(inside ? 0.12 : 0.58 + Math.min(speed, 7) * 0.16, ctx.currentTime, 0.34)
  if (volume > 0 && !inside && t > next) {
    next = t + 5 + Math.random() * 3
    const pan = 0.68 * Math.sin(t * 0.71)
    for (let i = 0; i < 9; i++) {
      const h = range()
      note(h, h * 1.6, 0.15, 0.012 + Math.random() * 0.021, Math.random() * 0.7, pan + 0.025 * i)
    }
    if (Math.random() < 0.32) note(210, 138, 4, 0.032)
  }
}
function range() {
  return Math.random() * 513 + 235
}

// The restored archive sings a phrase that the reef answers an octave above.
export function chorus() {
  note(110, 165, 5.6, 0.105)
  note(220, 165, 4.2, 0.065, 1.65)
  for (const [i, hz] of [330, 495, 554.37, 440, 330, 247.5, 330].entries()) {
    const t = 0.25 + i * 0.39
    note(hz, hz * 0.997, 2.25, 0.082, t)
    note(hz * 2, hz * 2.01, 1.9, 0.035, t + 2.86)
    note(hz, hz * 0.99, 2.7, 0.019, t + 3.17)
  }
}

// Bounded lookahead for the next likely cue. The offline HTML never fetches.
const takes = new Map<string, Promise<ArrayBuffer>>()
function remote(data: string) {
  return data.startsWith('https:') || data.startsWith('http:') || data.startsWith('file:')
}
export function recording(data: string) {
  if (!remote(data)) return Promise.resolve(Uint8Array.from(atob(data), (ch) => ch.charCodeAt(0)).buffer)
  const known = takes.get(data)
  if (known) return known
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 6500)
  const request = fetch(data, { signal: controller.signal })
    .then((r) => {
      if (!r.ok) throw Error('Narration unavailable')
      return r.arrayBuffer()
    })
    .finally(() => clearTimeout(timeout))
  if (takes.size >= 6) takes.delete(takes.keys().next().value!)
  takes.set(data, request)
  request.catch(() => {
    if (takes.get(data) === request) takes.delete(data)
  })
  return request
}
export function warmVoice(data: string) {
  if (remote(data)) void recording(data).catch(() => {})
}

// Pre-rendered dialogue uses its own gain so the ocean never masks a direction.
export function voiceChannel() {
  let current: AudioBufferSourceNode | undefined,
    generation = 0
  const cache = new Map<string, AudioBuffer>()
  let loading: (() => void) | undefined
  let ends: readonly number[] | undefined
  let ending = false
  let level: GainNode | undefined,
    start = 0,
    samples: Float32Array | undefined
  // Measure a short window on the playback clock. No microphone or frame-rate assumption.
  function mouth() {
    if (!current?.buffer || !samples || ctx.state !== 'running') return 0
    const rate = current.buffer.sampleRate
    const at = Math.floor((ctx.currentTime - start) * rate)
    const left = Math.max(0, at - Math.floor(rate * 0.035)),
      right = Math.min(samples.length, at + Math.floor(rate * 0.035))
    if (right <= left || at < 0) return 0
    let power = 0
    for (let i = left; i < right; i += 4) power += samples[i] ** 2
    return Math.min(1, Math.max(0, (Math.sqrt((4 * power) / (right - left)) - 0.012) * 10))
  }
  function stop() {
    generation++
    loading = undefined
    ending = false
    if (current) {
      current.onended = null
      // A quick fade avoids a pop when the next tap interrupts a word.
      const now = ctx.currentTime
      level?.gain.cancelScheduledValues(now)
      level?.gain.setValueAtTime(1, now)
      level?.gain.linearRampToValueAtTime(0, now + 0.035)
      current.stop(now + 0.04)
      samples = undefined
      current = undefined
    }
  }
  async function play(
    id: string,
    data: string,
    finished: (ok: boolean) => void,
    delay = 0,
    segment?: [number, number],
    sentenceEnds?: readonly number[],
  ) {
    stop()
    const ticket = generation
    ends = sentenceEnds
    // A cue superseded while it is still downloading should never arrive
    // late. Keep the fetch warm, and release its place in the queue.
    loading = () => {
      loading = undefined
      const skipped = ++generation
      queueMicrotask(() => {
        if (skipped === generation) finished(true)
      })
    }
    try {
      if (!enabled || !ctx) throw Error()
      if (ctx.state !== 'running') await ctx.resume()
      let audio = cache.get(data)
      if (!audio) {
        const bytes = await recording(data)
        if (ticket !== generation) return
        // decodeAudioData detaches the input, keep shared downloads intact.
        audio = await ctx.decodeAudioData(bytes.slice(0))
        if (cache.size >= 9) cache.delete(cache.keys().next().value!)
        cache.set(data, audio)
      }
      if (ticket !== generation) return
      loading = undefined
      const source = ctx.createBufferSource()
      current = source
      source.buffer = audio
      level = ctx.createGain()
      source.connect(level).connect(ctx.destination)
      const offset = segment?.[0] ?? 0
      const duration = segment ? Math.min(audio.duration, segment[1]) - offset : audio.duration
      if (duration <= 0) {
        current = undefined
        finished(true)
        return
      }
      samples = audio
        .getChannelData(0)
        .slice(Math.floor(offset * audio.sampleRate), Math.ceil((offset + duration) * audio.sampleRate))
      start = ctx.currentTime + Math.max(0.045, delay)
      source.onended = () => {
        if (ticket === generation) {
          current = undefined
          samples = undefined
          finished(true)
        }
      }
      source.start(start, offset, duration)
    } catch {
      if (ticket === generation) {
        loading = undefined
        current = undefined
        samples = undefined
        finished(false)
      }
    }
  }
  // During quick play, let Pip reach a breath before switching to the newest cue.
  function finishPhrase() {
    if (loading) {
      loading()
      return
    }
    if (!current?.buffer || !samples || ending) return
    ending = true
    const at = ctx.currentTime - start
    if (at < 0) {
      current.stop(ctx.currentTime)
      return
    }
    const rate = current.buffer.sampleRate
    const boundary = ends
      ? ends.find((t) => t > at + 0.035)
      : (nextBreath(samples, rate, Math.floor((at + 0.025) * rate)) ?? Infinity) / rate
    if (boundary !== undefined && Number.isFinite(boundary)) {
      level?.gain.setValueAtTime(1, start + boundary - 0.018)
      level?.gain.linearRampToValueAtTime(0, start + boundary)
      current.stop(start + boundary)
    }
  }
  return {
    stop,
    play,
    mouth,
    finishPhrase,
    elapsed: () => (current ? Math.max(0, ctx.currentTime - start) : 0),
  }
}

// Require sustained silence, skipping brief gaps between syllables.
export function nextBreath(pcm: Float32Array, rate: number, offset: number) {
  const quietWindow = Math.ceil(rate * 0.155)
  let since = offset
  for (let i = offset; i < pcm.length; i += 4) {
    if (Math.abs(pcm[i]) > 0.007) since = i + 4
    if (i - since >= quietWindow) return since + Math.floor(quietWindow * 0.65)
  }
  return undefined
}

// A short audible model of a dolphin's click train. The faint reply is
// synchronized with the returning ring. This is an illustration, not a recording.
export function echoClicks(returning: boolean, pan = returning ? 0.51 : -0.46) {
  if (!enabled || !ctx) return
  const rate = ctx.sampleRate
  const buffer = ctx.createBuffer(1, Math.ceil(rate * 0.26), rate)
  const pcm = buffer.getChannelData(0)
  for (let i = 0; i < 5; i++) {
    const start = Math.floor(rate * (0.066 * i - 0.003 * i * i))
    for (let j = 0; j < rate * 0.012; j++) {
      const t = j / rate
      const phase = 2 * Math.PI * (returning ? 2200 : 3300) * t
      pcm[start + j] =
        (returning ? 0.22 : 0.46) *
        Math.sin(phase + 0.8 * Math.sin(phase * 0.63)) *
        Math.min(1, t * 4300) *
        Math.exp(-470 * t)
    }
  }
  const source = ctx.createBufferSource()
  source.buffer = buffer
  stereo(source, pan)
  source.start()
}
