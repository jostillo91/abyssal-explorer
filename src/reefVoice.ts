// Complete phrases from the existing takes. Cut only in recorded silences.
import { lines as story, clips as takes } from './voices.ts'
export const lines = {
  ...story,
  hi: 'Hi there!',
  friends: 'Tap a friend to say hello!',
  sound: 'I like that sound!',
  letsSwim: "Let's go for a swim!",
}
export type Line = keyof typeof lines
export const clips = {
  ...takes,
  hi: takes.hello,
  friends: takes.done,
  sound: takes.other,
  letsSwim: takes.greetReplay,
}
export const segments: Partial<Record<Line, [number, number]>> = {
  hi: [0, 0.93],
  friends: [2.8, 4.61],
  sound: [0, 1.7],
  letsSwim: [0.88, 2.36],
}
