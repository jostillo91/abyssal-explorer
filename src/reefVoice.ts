import { trailClips, trailLines } from './trailVoice.ts'
import { journeyClips, journeyLines } from './journeyVoice.ts'
import { coastClips, coastLines } from './coastVoice.ts'
import { taleClips, taleLines } from './taleVoice.ts'
import { biologyLines, biologyClips } from './biologyVoice.ts'
// Complete phrases from the existing takes. Cut only in recorded silences.
import { lines as story, clips as takes } from './voices.ts'
export const lines = {
  ...journeyLines,
  ...trailLines,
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
  ...trailClips,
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

// Safe sentence endings in the edited files (seconds). A comma or a dramatic
// pause inside a question is not a safe point to start another instruction.
const sentenceEnds: Partial<Record<Line, number[]>> = {
  trailDot: [0.95],
  trailHome: [1.55],
  trailSpecks: [1.76],
  trailFeed: [1.39],
  trailEyes: [2.58],
  trailDen: [1.75],
  trailClick: [1.38],
  trailBubbles: [1.34],
  trailCalf: [2.12],
  trailCall: [0.92, 2.9],
  trailCloser: [1.64],
  questIntro: [2.08],
  questAgain: [1.91],
  questClown: [2.22],
  questManta: [1.94],
  questOctopus: [2.11],
  questDolphin: [2.2],
  questEcho: [1.55],
  questGarden: [1.72],
  questNet: [1.73],
  questWhale: [2.79],
  questTry: [1.3],
  questMap: [1.64],
  questReturn: [1.53],
  questSub: [1.61],
  learnOctopus: [1.95, 3.6, 6.6],
  learnOtter: [1.82, 3.11],
  learnWhale: [2.33, 4.17, 6.04],
  havenOtter: [1.8, 4.04],
  havenJelly: [1.55, 3.52],
  havenTurtle: [1.91, 3.25],
  gardenHere: [1.78],
  gardenGrew: [2.23],
}
export function breaksFor(line: Line) {
  if (line in trailLines || line in journeyLines || line in coastLines) return sentenceEnds[line] ?? []
}
