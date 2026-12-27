import { part as take1 } from './journeyTake1.ts'
import { part as take2 } from './journeyTake2.ts'
import { part as take3 } from './journeyTake3.ts'
// Pip - Reef Buddy, Eleven v4. Each prompt is one uninterrupted take.
export const journeyLines = {
  questIntro: "Our reef needs a guardian! Tap the glowing shell and let's help our ocean friends!",
  questAgain: 'Welcome back, explorer! Tap the glowing shell for your next adventure.',
  questClown: 'Dot needs a safe place to hide. Can you tap the wiggly sea anemone?',
  winClown: 'Safe at home! Those stinging tentacles help protect clownfish like Dot.',
  questManta: 'What does a manta ray eat? Can you find the cloud of plankton?',
  winManta: 'Yum! She filters those tiny animals right out of the water.',
  questOctopus: 'One of those rocks has eyes! Can you spot the octopus?',
  winOctopus: 'You found her! Changing color helps her hide from hungry neighbors.',
  questDolphin: 'Poppy needs to find her breakfast. Tap the dolphin to send out clicks.',
  questEcho: 'Listen for the echo! Which way did the little fish go?',
  winDolphin: 'There they are! The returning sound helps Poppy find her food.',
  questGarden: "Let's clean up the cove! Tap the litter inside the shiny bubbles.",
  questNet: "Let's free the turtle! Tap the floats on the net.",
  questPlant: 'Tap the glowing shells to grow a coral garden!',
  winGarden: 'You brought the garden back to life! Now little fish can shelter here.',
  questWhale: 'Our baby humpback is looking for her mom. Find the big whale with a tail like hers.',
  winWhale: 'Together again! The calf swims beside her mom and drinks her milk.',
  questFinal: 'You did it, ocean guardian! The reef is full of friends. Come visit them whenever you like!',
  questTry: "Let's look again. Follow the sparkle!",
  questTools: 'Pick a picture to use your gear, or tap the glowing shell to keep exploring.',
  questHome: 'Tap the window to meet a friend, or decorate your home!',
  questMap: "Tap a picture to visit. The star shows where you've been.",
  questReturn: "We're far away. Tap the house to swim back to the reef.",
  questCamera: 'Find a friend and tap the camera to take a picture!',
  questSub: 'Hop in your submarine! Hold the water to zoom along.',
  questSonar: 'Tap the ripples to see where our ocean friends are hiding.',
} as const
export const journeyClips = { ...take1, ...take2, ...take3 } as const
