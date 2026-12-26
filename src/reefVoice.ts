import { journeyClips, journeyLines } from './journeyVoice.ts'
import { coastClips, coastLines } from './coastVoice.ts'
import { taleClips, taleLines } from './taleVoice.ts'
import { biologyLines, biologyClips } from './biologyVoice.ts'
// Complete phrases from the existing takes. Cut only in recorded silences.
import { lines as story, clips as takes } from './voices.ts'
export const lines = {
  ...journeyLines,
  ...coastLines,
  ...story,
  ...taleLines,
  ...biologyLines,
  findTurtle: 'Can you find the sea turtle?',
  foundTurtle: 'You found her!',
  hi: 'Hi there!',
  friends: 'Tap a friend to say hello!',
  sound: 'I like that sound!',
  letsSwim: "Let's go for a swim!",
}
export type Line = keyof typeof lines
export const clips = {
  ...journeyClips,
  ...coastClips,
  ...takes,
  ...taleClips,
  ...biologyClips,
  findTurtle: takes.find,
  foundTurtle: takes.bubbles,
  hi: takes.hello,
  friends: takes.done,
  sound: takes.other,
  letsSwim: takes.greetReplay,
}
export const segments: Partial<Record<Line, [number, number]>> = {
  findTurtle: [2.67, 4.31],
  foundTurtle: [0, 1.46],
  hi: [0, 0.93],
  friends: [2.8, 4.61],
  sound: [0, 1.7],
  letsSwim: [0.88, 2.36],
}
