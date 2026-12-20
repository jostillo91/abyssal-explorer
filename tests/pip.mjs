import { Garden, shells, palette, friends } from '../src/story.ts'
import { clips, lines } from '../src/voices.ts'
import assert from 'node:assert/strict'

for (const name of Object.keys(lines)) {
  const data = Buffer.from(clips[name], 'base64')
  assert.equal(data.subarray(0, 3).toString(), 'ID3')
  assert(data.length > 3000, name)
}
for (const [index, shell] of shells.entries()) {
  const game = new Garden()
  const cues = new Set()
  const tap = (id, expected) => {
    const actual = game.tap(id)
    assert.equal(actual, expected)
    if (actual) assert(lines[actual])
    cues.add(game.hint)
    assert(lines[game.direction])
  }
  tap('pip', 'find')
  tap('jelly', 'jelly')
  tap('fish', 'fish')
  tap('turtle', 'bubbles')
  tap('bubble2', 'two')
  tap('bubble2', undefined)
  tap('bubble0', 'one')
  tap('bubble1', 'free')
  tap('seed', 'choose')
  tap(shell, palette[index])
  const next = game.target
  tap(shell, 'other')
  assert.equal(game.target, next)
  for (const step of ['grow', 'more', 'done']) tap(game.target, step)
  assert.equal(game.stage, 'garden')
  for (const id of friends) tap(id, id + 'Fact')
  tap('again', 'hello')
  assert.equal(game.left.length, 3)
  assert.equal(game.beat, 0)
  assert.equal(cues.size, 7)
  for (const hint of cues) assert(lines[hint])
}
console.log(
  'Pip • all three gardens, retries, hints, animal facts, replay and',
  Object.keys(lines).length,
  'narration clips passed',
)
import { nextBreath } from '../src/audio.ts'
const sentence = new Float32Array(24000).fill(0.2)
assert.equal(nextBreath(sentence, 24000, 0), undefined)
sentence.fill(0, 1000, 2700)
assert.equal(nextBreath(sentence, 24000, 0), undefined)
sentence.fill(0, 9000, 15500)
const cut = nextBreath(sentence, 24000, 0)
assert(cut > 9000 && cut < 15500)
assert.equal(nextBreath(sentence, 24000, 16000), undefined)
