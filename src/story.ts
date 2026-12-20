import type { Line } from './voices.ts'

export const friends = ['fish', 'turtle', 'jelly'] as const
export const shells = ['shell0', 'shell1', 'shell2'] as const
export const palette = ['pink', 'gold', 'blue'] as const
export const bubbles = ['bubble0', 'bubble1', 'bubble2']
type Stage = 'hello' | 'find' | 'pop' | 'seed' | 'plant' | 'song' | 'garden'
export class Garden {
  stage: Stage = 'hello'
  order: string[] = [...friends]
  left = [...bubbles]
  color = 0
  melody = [0, 1, 2]
  beat = 0
  constructor() {
    // A different hiding place for each visit.
    this.order.push(...this.order.splice(0, Math.floor(Math.random() * 3)))
  }
  get options(): readonly string[] {
    switch (this.stage) {
      case 'hello':
        return ['pip']
      case 'find':
        return this.order
      case 'pop':
        return this.left
      case 'seed':
        return ['seed']
      case 'plant':
      case 'song':
        return shells
      case 'garden':
        return [...this.order, 'again']
    }
  }
  get target() {
    if (this.stage === 'find') return 'turtle'
    if (this.stage === 'song') return shells[this.melody[this.beat]]
    if (this.stage === 'plant' || this.stage === 'garden') return ''
    return this.options[0]
  }
  get direction(): Line {
    switch (this.stage) {
      case 'hello':
        return 'hello'
      case 'find':
        return 'find'
      case 'pop':
        return (['one', 'two', 'bubbles'] as const)[this.left.length - 1]
      case 'seed':
        return 'free'
      case 'plant':
        return 'choose'
      case 'song':
        return ([palette[this.color], 'grow', 'more'] as const)[this.beat]
      case 'garden':
        return 'done'
    }
  }
  get hint(): Line {
    return (
      {
        hello: 'helloHint',
        find: 'findHint',
        pop: 'popHint',
        seed: 'seedHint',
        plant: 'chooseHint',
        song: 'songHint',
        garden: 'again',
      } as const
    )[this.stage]
  }
  tap(id: string): Line | undefined {
    if (!this.options.includes(id)) return
    switch (this.stage) {
      case 'hello':
        this.stage = 'find'
        break
      case 'find':
        if (id === 'jelly' || id === 'fish') return id
        this.stage = 'pop'
        break
      case 'pop':
        this.left = this.left.filter((b) => b !== id)
        if (!this.left.length) this.stage = 'seed'
        break
      case 'seed':
        this.stage = 'plant'
        break
      case 'plant': {
        this.color = shells.findIndex((s) => s === id)
        const start = (this.color + 1) % 3
        this.melody = [start, (start + 1) % 3, this.color]
        this.stage = 'song'
        break
      }
      case 'song':
        if (id !== this.target) return 'other'
        if (++this.beat === 3) this.stage = 'garden'
        break
      case 'garden':
        if (id === 'again') Object.assign(this, new Garden())
        else return id === 'turtle' ? 'turtleFact' : id === 'fish' ? 'fishFact' : 'jellyFact'
    }
    return this.direction
  }
}
