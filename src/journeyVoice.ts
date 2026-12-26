import { part as a } from './journeyTake1.ts'
import { part as b } from './journeyTake2.ts'
import { part as c } from './journeyTake3.ts'
// Pearl · Guardians of the Living Reef
export const journeyLines = {
  questIntro: 'Our reef needs a guardian! Tap the glowing shell to help Pip bring the animals home.',
  questAgain: 'Welcome back, explorer! Tap the glowing shell for your next adventure.',
  questClown: 'Dot needs a safe place to hide. Can you tap the wiggly sea anemone?',
  winClown: 'Safe at home! Those stinging tentacles help protect clownfish like Dot.',
  questManta: 'Our manta ray eats tiny drifting animals. Can you find the cloud of plankton?',
  winManta: 'Yum! She filters those little animals right out of the water.',
  questOctopus: 'One of those rocks has eyes! Look closely. Can you spot the octopus?',
  winOctopus: 'You found her! Changing color helps her hide from hungry neighbors.',
  questDolphin: 'Poppy needs to find her breakfast. Tap the dolphin to send out clicks.',
  questEcho: 'Listen for the echo! Which way did the little fish go?',
  winDolphin: 'There they are! The returning sound helps Poppy find her food.',
  questGarden: "Let's clean up the cove! Tap the litter inside the shiny bubbles.",
  questNet: "Let's free the turtle! Tap the floats on the net.",
  questPlant: 'Tap the glowing spots to grow a coral garden!',
  winGarden: 'You brought the garden back to life! Now little fish can shelter here.',
  questWhale: 'A baby humpback is looking for her mom. Find the big whale with a tail like hers.',
  winWhale: 'Together again! The calf swims beside her mom and drinks her milk.',
  questFinal: 'You did it, ocean guardian! The reef is full of friends. Come visit them whenever you like!',
  questTry: "Let's look again. Follow the sparkle!",
  questTools: 'Pick a picture to use your new gear, or tap the glowing shell to keep exploring.',
  questHome: 'Tap the window to meet a friend, or decorate your home!',
  questMap: "Tap a picture to visit. The star shows where you've been.",
  questReturn: "We're far away. Tap the house to swim back to the reef.",
  questCamera: 'Find a friend and tap the camera to take a picture!',
  questSub: 'Hop in your submarine! Hold the water to zoom along.',
  questSonar: 'Tap the ripples to see where our ocean friends are hiding.',
} as const
export const journeyClips = { ...a, ...b, ...c } as const
