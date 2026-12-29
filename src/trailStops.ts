import { V } from './ocean.ts'
import type { Chapter } from './journey.ts'
import type { Line } from './reefVoice.ts'

export type TrailId = Exclude<Chapter, 'garden'>
type Point = [number, number, number]
export type Action =
  | 'school'
  | 'hide'
  | 'plankton'
  | 'feed'
  | 'eyes'
  | 'den'
  | 'click'
  | 'echo'
  | 'breach'
  | 'song'
function stop(view: Point, point: Point, action: Action, line: Line) {
  return { view: new V(...view), point: new V(...point), action, line }
}
export const trails = {
  clown: [
    stop([0, -5.7, 10], [0, -6, 6.4], 'school', 'trailDot'),
    stop([-2, -5.9, 2], [-2, -6.35, -1.6], 'hide', 'trailHome'),
  ],
  manta: [
    stop([3, -3, -7], [3, -3.4, -11], 'plankton', 'trailSpecks'),
    stop([4, -4, -18], [4, -4, -22], 'feed', 'trailFeed'),
  ],
  octopus: [
    stop([-14, -7.6, -2], [-17.55, -8.3, -2], 'eyes', 'trailEyes'),
    stop([-27, -12.15, -2], [-31, -13.5, -2], 'den', 'trailDen'),
  ],
  dolphin: [
    stop([-3.7, -5.8, -6], [-3.7, -5.8, -10], 'click', 'trailClick'),
    stop([-3.7, -6.6, -16], [-3.7, -6.6, -20], 'echo', 'trailBubbles'),
  ],
  whale: [
    stop([13, -3, 19], [17, -3, 19], 'breach', 'trailCalf'),
    stop([24, -3, 22], [28, -3, 22], 'song', 'trailCall'),
    stop([31, -4, 12], [31, -4, 8], 'song', 'trailCloser'),
  ],
} as const

export type Stop = ReturnType<typeof stop>
