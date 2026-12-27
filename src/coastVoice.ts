import { part as take1 } from './coastTake1.ts'
import { part as take2 } from './coastTake2.ts'
// Pip - Reef Buddy, Eleven v4. Each prompt is one uninterrupted take.
export const coastLines = {
  learnOctopus:
    "Can you spot the octopus? Tap her and watch! She changes color to blend in with the rocks. That's camouflage!",
  learnOtter:
    'Look at that sea otter! Tap the clam. Some sea otters use a rock as a tool to crack open shells.',
  learnWhale:
    'Here comes a humpback whale! Tap that big tail. Up and down it goes! Those two wide parts are called flukes.',
  havenOtter: 'We found a sea otter! Look how she floats on her back. She can use her tummy like a table!',
  havenJelly: 'A jellyfish! Watch its bell squeeze. It pushes water out to move.',
  havenTurtle: 'Look above the treasure chest! A sea turtle! See how she swims with her front flippers?',
  gardenHere: 'We found a garden! Tap the glowing pearl to help a friend.',
  gardenGrew: 'Look at our garden grow! Tap the little fish to follow them.',
} as const
export const coastClips = { ...take1, ...take2 } as const
