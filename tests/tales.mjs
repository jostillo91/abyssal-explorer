import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { Storybook, storyKey, clues, tales } from '../src/tales.ts'
import { ReefHome } from '../src/reefHome.ts'
import { lines, clips } from '../src/reefVoice.ts'

const store = new Map([[storyKey, '{bad save']])
globalThis.localStorage = {
  getItem: (k) => store.get(k),
  setItem: (k, v) => store.set(k, v),
}
const book = new Storybook()
const home = new ReefHome()
const discoveries = {
  seen: new Set(),
  hearts: new Set(),
  favorites: new Set(),
  garden: false,
  deep: false,
  charted: false,
  stories: book.finished,
}
home.open(discoveries)
assert.equal(home.hasGift(discoveries), false)
const layouts = [
  [320, 742],
  [375, 700],
  [390, 844],
  [768, 1024],
  [1024, 768],
  [844, 390],
  [720, 320],
  [1920, 1080],
]
const cues = new Set(['story0'])
for (const id of tales) {
  assert.equal(book.recommended, id)
  book.begin(id)
  for (let step = 0; step < 4; step++) {
    assert.equal(book.advance(), false)
    assert.equal(book.done, step === 3)
    cues.add(book.line)
    if (!book.done) assert(clues[id][step])
    for (const [w, h] of layouts) {
      const cam = new PerspectiveCamera(w / h < 0.92 ? 78 : 65, w / h, 0.055, 130)
      for (let j = 0; j < 30; j++) {
        const { x, y } = book.frame(cam, 0.171, true, j >= 15)
        if (book.done) continue
        const r = Math.min(105, Math.max(32.5, 0.12 * Math.min(w, h)))
        assert(
          Math.min(x, 1 - x) * w > r && y * h > r + 50 && (1 - y) * h > r + 24,
          [id, step, j, w, h, x, y].join(' '),
        )
      }
    }
    assert.equal(book.step, step)
    const reload = new Storybook()
    reload.begin(id)
    assert.equal(reload.step, step % 3)
    assert.equal(reload.finished.has(id), step === 3)
    assert.equal(book.advance(), step !== 3)
  }
}
assert.equal(cues.size, 13)
for (const cue of cues) {
  assert(lines[cue])
  assert(Buffer.from(clips[cue], 'base64').length > 12000)
}
assert(home.hasGift(discoveries))
home.open(discoveries)
for (const gift of ['Poppy', 'Sunny', 'Dot']) {
  assert.equal(home.gift('souvenir'), gift)
  home.swap('souvenir')
  assert.equal(home.chosen.souvenir, gift)
}
assert(!home.hasGift(discoveries))
book.begin('clown', true)
assert.equal(book.step, 0)
assert.deepEqual(book.finished, new Set(tales))
store.set(
  storyKey,
  JSON.stringify({ progress: { horse: -1, clown: 3, dolphin: 1.5 }, finished: ['unknown'] }),
)
const bad = new Storybook()
for (const id of tales) {
  bad.begin(id)
  assert.equal(bad.step, 0)
}
assert.equal(bad.finished.size, 0)
globalThis.localStorage = {
  getItem() {
    throw Error()
  },
  setItem() {
    throw Error()
  },
}
const restricted = new Storybook()
restricted.begin('horse')
restricted.frame(new PerspectiveCamera(), 1, true, false)
assert(restricted.advance())
console.log(
  'Ocean adventures • 3 stories, 13 recordings, 8 layouts, tap targets, keepsakes, replay and recovery passed',
)
