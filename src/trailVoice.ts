import { part as take1 } from './trailTake1.ts'
import { part as take2 } from './trailTake2.ts'
// Pip - Reef Buddy, Eleven v4. Each prompt is one uninterrupted take.
export const trailLines = {
  trailDot: 'Look! Can you tap the little striped clownfish?',
  trailHome: "Where's Dot's home? Tap the pink, wiggly tentacles!",
  trailSpecks: "Our manta's hungry! Can you find the tiny golden specks?",
  trailFeed: "Let's help her eat. Tap each little cloud of plankton.",
  trailEyes: 'Is that a rock, or an octopus? Tap the one with eyes!',
  trailDen: "She's hiding again! Can you spot her in the cave?",
  trailClick: "There's Poppy! Tap her to send out a click!",
  trailBubbles: 'Hear that echo? Tap the little fish hiding in the bubbles.',
  trailCalf: 'Look at that baby whale! Can you tap her big tail?',
  trailCall: 'Listen. Which bubbles are calling back? Tap the ones that glow!',
  trailCloser: "We're getting closer! Tap the glowing bubbles one more time.",
} as const
export const trailClips = { ...take1, ...take2 } as const
