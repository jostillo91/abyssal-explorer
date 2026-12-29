import {
  Journey,
  FieldScene,
  Sanctuary,
  colors,
  instructions,
  rewards,
  steps,
  wins,
  type Chapter,
} from './journey.ts'
import { Visitors } from './visitors.ts'
import { Havens, havens } from './havens.ts'
import { Trail, trails, type TrailId } from './trails.ts'
import { PearlCurrent, gardens, overlook } from './current.ts'
import { Gear, gearIcons, type Tool } from './equipment.ts'
import { echoClicks } from './audio.ts'
import { inReef } from './routes.ts'
import { preferences, comfortKey, turn, paddlePower } from './comfort.ts'
import { Storybook, clues, tales, titles, shellIcon } from './tales.ts'
import { ReefHome, cottage, furniture } from './reefHome.ts'
import { tasks } from './guardian.ts'
import { crest } from './guardianArt.ts'
import { Sightings, behaviors, type Behavior } from './ecology.ts'
import { pages, ports, Passport, tabIcons } from './openWater.ts'
import { LivingOcean, lessons, friends, isFriend, type AnimalID } from './biology.ts'
import { isNewcomer } from './coast.ts'
import { coastPicture } from './coastPicture.ts'
import type * as T from 'three'
import { stops, collectible, type Visit } from './reef.ts'
import { places, isPlace, type Place } from './routes.ts'
import { fishBadge } from './shoal.ts'
import { Companion } from './companion.ts'
import { ambient, note, startAudio, releaseAudio, voiceChannel, warmVoice } from './audio.ts'
import { art, drawings, glyph, portArt } from './pipArt.ts'
import { breaksFor, clips, lines, segments, type Line } from './reefVoice.ts'

const icons = {
  simple: 'M2 12Q12 -2 22 12Q12 26 2 12ZM9 12A3 3 0 1 0 15 12A3 3 0 1 0 9 12M4 21L20 3',
  show: 'M2 12Q12 -2 22 12Q12 26 2 12ZM9 12A3 3 0 1 0 15 12A3 3 0 1 0 9 12',
  up: 'M5 15L12 8L19 15',
  down: 'M5 9L12 16L19 9',
  home: 'M3 11L12 3L21 11V21H15V14H9V21H3Z',
  repeat: 'M3 9H7L12 4V20L7 15H3ZM16 9Q19 12 16 15M19 5Q26 12 19 19',
  pause: 'M8 5V19M16 5V19',
  play: 'M6 4L20 12L6 20Z',
  silent: 'M3 9H7L12 4V20L7 15H3ZM16 9L22 15M22 9L16 15',
  captions: 'M10 10Q6 7 6 12T10 14M18 10Q14 7 14 12T18 14M2 5H22V19H2Z',
}
const names: Record<string, string> = {
  deck: 'Home and equipment',
  animalsTab: 'Animal adventures',
  gearTab: 'Equipment and pictures',
  homeTab: 'Home, stories and friends',
  journey: 'Guardians of the Living Reef',
  sky: 'Change time of day',
  suit: 'Change diving colors',
  camera: 'Underwater camera',
  sonar: 'Wildlife sonar',
  sub: 'Pilot the submarine',
  gallery: 'Photo album',
  useTool: 'Use equipment',
  haven: 'Follow Pip to a secret habitat',
  deckReward: 'Open reward',
  continue: 'Continue adventure',
  simple: 'Hide extra swimming controls',
  show: 'Show all swimming controls',
  gentle: 'Gentle swim and reduced motion',
  stories: 'Ocean adventures with Pearl',
  storyAction: 'Help your friend',
  another: 'Choose another story',
  again: 'Play this story again',
  storySwim: 'Swim with Pip to the habitat',
  cottage: 'Visit your underwater home',
  window: 'Meet the visitor',
  visitor: 'Invite another ocean friend',
  lamp: 'Change the lantern and room color',
  planter: 'Change the reef planter',
  souvenir: 'Change the keepsake',
  guard: 'Ocean Guardian',
  retryGarden: 'Play Ocean Guardian again',
  lens: 'Explore marine life',
  action: 'Make the animal move again',
  favorite: 'Favorite animal',
  filter: 'Show favorites',
  spin: 'Turn the animal around',
  habitat: 'Swim with Pip to this habitat',
  next: 'Next ocean friend',
  choices: 'Pick another animal',
  page0: 'Reef friends map',
  page1: 'Ruins and forests map',
  page2: 'Submarine and volcanic shelf map',
  page3: 'Deep ocean map',
  fry0: 'Free the left baby fish',
  fry1: 'Free the middle baby fish',
  fry2: 'Free the right baby fish',
  map: 'Explore the ocean',
  rainbow: 'Rainbow Reef',
  forest: 'Kelp Forest',
  lagoon: 'Dolphin Lagoon',
  ship: 'Sunken Ship',
  cave: 'Glow Caverns',
  album: 'Reef friends',
  back: 'Back to swimming',
  dolphin: 'Play with the dolphin',
  clown: 'Swim with the clownfish',
  star: 'Dancing starfish',
  egg: 'Hatch the speckled egg',
  pearl: 'Open the pearl shell',
  reef: 'Return to the reef',
  follow: 'Follow Pip',
  home: 'Go home',
  up: 'Swim up',
  down: 'Swim down',
  repeat: 'Hear Pip again',
  pause: 'Pause',
  play: 'Keep playing',
  silent: 'Turn on sound',
  captions: 'Captions',
  pip: 'Pip',
  turtle: 'Sea turtle',
}
steps.forEach((k, i) => (names['chapter' + i] = 'Guardian adventure, ' + k))
for (let i = 0; i < 6; i++) names['shot' + i] = 'Underwater photo ' + (i + 1)
for (const id of tales) names['tale-' + id] = titles[id]
for (const [i, task] of tasks.entries()) names['care' + i] = task
for (const port of ports) names[port.key] = port.title
for (const id of friends) {
  names['learn-' + id] = lessons[id][0]
  names['photo-' + id] = 'Photo expedition, ' + lessons[id][0]
}
const picture = (id: AnimalID) =>
  isNewcomer(id) ? coastPicture(id) : art(id === 'horse' ? 'forest' : id === 'clown' ? 'fish' : id)
function button(id: string, body: string, classes = '') {
  return `<button data-pip="${id}" aria-label="${names[id]}" class="${classes}">${body}</button>`
}
const iconButton = (id: keyof typeof icons) => button(id, glyph(icons[id]), 'pearl')
export class Little {
  progress = new Journey()
  field = new FieldScene()
  sanctuary = new Sanctuary()
  private current?: PearlCurrent
  private visitors?: Visitors
  private offscreen = 0
  private coachTarget?: HTMLElement
  private idleTime = 0
  private demonstrated = false
  private coach(dt: number, button?: HTMLElement, line?: Line) {
    if (this.coachTarget !== button) {
      this.coachTarget?.classList.remove('demonstrate')
      this.coachTarget = button
      this.idleTime = 0
      this.demonstrated = false
    }
    if (!button || !line || this.demonstrated) return
    this.idleTime += dt
    if (this.idleTime < 9 || this.speaking || this.pending) return
    this.demonstrated = true
    button.classList.add('demonstrate')
    this.buddy.pip.react('look')
    if (!this.muted) this.say(line, false)
  }
  private miss() {
    if (this.coachTarget && !this.demonstrated) this.idleTime = Math.min(this.idleTime + 4, 9)
    if (this.speaking !== 'questTry' && !this.demonstrated) this.respond('questTry')
    this.buddy.pip.react('look')
  }
  private localTrip = false
  private trail = new Trail()
  private trailButtons: HTMLButtonElement[] = []
  private sanctuaries = new Havens()
  private detour?: Tool
  private unlocked?: Tool
  private crossing = false
  private gardenDelay = 0
  private finishRoute() {
    this.detour = undefined
    this.trail?.end()
    this.buddy.seeking = false
    this.buddy.lead = undefined
    this.crossing = false
    this.buddy.cancelRoute()
    this.trailButtons?.forEach((b) => (b.hidden = true))
  }
  private parade() {
    this.finishRoute()
    this.crossing = true
    this.buddy.seeking = true
    this.gear.goal = undefined
    this.buddy.swimToLookout(overlook)
  }
  private waypoint(id: TrailId, i: number) {
    this.trail.begin(id, i)
    if (!this.muted) warmVoice(clips[this.trail.line])
    this.buddy.seeking = true
    this.buddy.swimToLookout(this.trail.stop)
  }
  private travelFrame(cam: T.PerspectiveCamera, dt: number) {
    const t = this.trail,
      b = this.buddy
    if (this.detour && !b.following) {
      this.detour = undefined
      b.seeking = false
    }
    if (this.crossing && !b.following) {
      this.crossing = b.seeking = false
      if (b.position.distanceTo(overlook.view) < 0.9) {
        this.current!.celebrate(b.time)
        this.progress.finale = false
        this.progress.save()
        b.pip.react('twirl')
        this.respond('questFinal')
      }
    }
    if (!t.active) return false
    const event = t.frame(cam, dt, this.muted, b.reduced, b.following)
    if (event === 'speak') this.respond(t.line)
    if (event === 'advance') {
      const id = t.id!,
        index = t.index + 1
      if (!this.progress.has(id)) this.progress.remember(id, index)
      if (t.next) this.waypoint(id, index)
      else {
        this.finishRoute()
        this.encounter(id)
        return true
      }
    }
    // Reframe a lost target after a brief pause, only at the lookout.
    // A swimmer who steers away can still explore freely.
    if (
      !t.ready &&
      !t.won &&
      !b.following &&
      !b.moving &&
      this.pointer === -1 &&
      cam.position.distanceTo(t.stop.view) < 1.65
    ) {
      this.offscreen += dt
      if (this.offscreen > 1.6) {
        t.remind()
        b.swimToLookout(t.stop)
        this.offscreen = 0
      }
    } else this.offscreen = 0
    const slots = t.slots(cam)
    this.trailButtons.forEach((n, i) => {
      if (!n.hidden && !slots.some((s) => s.i === i)) n.hidden = true
    })
    for (const slot of slots) {
      const n = this.trailButtons[slot.i]
      n.hidden = false
      n.setAttribute('aria-label', slot.label)
      n.style.cssText =
        'left:' + slot.x + '%;top:' + slot.y + '%;width:clamp(54px,' + Math.min(27, slot.size) + 'vmin,128px)'
      n.classList.toggle('reveal', slot.i === t.answer && t.hint)
    }
    this.coach(dt, t.ready && !t.won ? this.trailButtons[t.answer] : undefined, t.line)
    return false
  }
  private gear = new Gear()
  private resumeMission = false
  private deckMission = false
  private restoreMission() {
    this.deckMission = this.resumeMission = false
    this.mode = 'mission'
    this.render()
    this.say(this.missionCue, false)
  }
  private remindSwimmer() {
    this.trail?.remind()
    const g = this.buddy.guardian
    if (g?.active && !g.finished) this.say(this.gardenCue(), false)
  }
  private wantGarden = false
  private finalCue = false
  private photo: number | AnimalID = -1
  private get fullPhoto() {
    return typeof this.photo === 'string' ? this.gear.collection[this.photo] : this.gear.photos[this.photo]
  }
  private photoGrid() {
    const g = this.gear
    if (this.fullPhoto)
      return button('gallery', '<img alt="" src="' + this.fullPhoto + '">', 'snapshot fullSnap')
    const recent = g.photos
      .map((s, i) => button('shot' + i, '<img alt="" src="' + s + '">', 'snapshot'))
      .join('')
    const subjects = friends
      .map((id) => {
        const s = g.collection[id]
        return button(
          'photo-' + id,
          s
            ? '<img alt="" src="' + s + '"><i>' + picture(id) + '</i>'
            : picture(id) + '<i>' + gearIcons.camera + '</i>',
          'snapshot speciesPhoto' + (s ? ' collected' : ''),
        )
      })
      .join('')
    return (
      '<div class="wildPhotos">' +
      subjects +
      '</div>' +
      (recent ? '<div class="recentPhotos">' + recent + '</div>' : '')
    )
  }
  private equip(tool: Tool) {
    const g = this.gear
    this.unlocked = undefined
    g.tool = tool
    g.ping = -20
    g.focus = g.goal = undefined
    this.invited = true
    this.goSwim()
    this.respond(tool === 'sub' ? 'questSub' : tool === 'camera' ? 'questCamera' : 'questSonar')
  }
  private night?: boolean
  private sunTime = 0
  private hintTime = 0
  private showClue = false
  private returningGarden?: Chapter
  private advertised = false
  private nextNudge = 35
  get onMission() {
    return this.active && this.mode === 'mission'
  }
  private weatherShift = 0
  get rain() {
    if (!this.swimming || this.buddy.reduced) return 0
    // Vary the spacing of showers. Clouds break gradually without lightning.
    const t = this.sunTime
    const front =
      Math.max(0, Math.sin(t * 0.045 - 1.2 + (this.weatherShift ?? 0) * Math.sin((t - 60) * 0.021))) ** 4
    return front * (0.96 + 0.04 * Math.cos((t - 60) * 0.43))
  }
  get day() {
    if (!this.swimming) return 1
    return this.night === undefined
      ? 0.755 + 0.245 * Math.cos((this.sunTime * Math.PI) / 145)
      : this.night
        ? 0.51
        : 1
  }
  private get missionCue(): Line {
    if (this.field.done) return wins[this.field.chapter]
    return this.field.line
  }
  private deckKeys() {
    const p = this.progress
    return [
      'journey',
      'cottage',
      'stories',
      'guard',
      'album',
      'reef',
      'sky',
      ...(p.has('clown') ? ['suit'] : []),
      ...(p.has('manta') ? ['camera', 'gallery'] : []),
      ...(p.has('octopus') ? ['sonar'] : []),
      ...(p.has('dolphin') ? ['sub'] : []),
    ]
  }
  private deckTab = 'animalsTab'
  private get deckTabs() {
    return ['animalsTab', 'gearTab', 'homeTab']
  }
  private get deckPage() {
    if (this.deckTab === 'animalsTab') return steps.map((_, i) => 'chapter' + i)
    const home = ['cottage', 'stories', 'guard', 'album', 'reef']
    return this.deckKeys().filter((k) => k !== 'journey' && home.includes(k) === (this.deckTab === 'homeTab'))
  }
  private get deckCue(): Line {
    if (this.deckTab === 'homeTab') return 'friends'
    return this.deckTab === 'animalsTab' && this.progress.completed
      ? 'questMap'
      : this.progress.completed
        ? 'questTools'
        : 'questIntro'
  }
  private deck() {
    const p = this.progress,
      g = this.gear
    const back = button('back', glyph('M6 6L18 18M18 6L6 18'), 'pearl')
    if (this.mode === 'photos') {
      this.root.innerHTML =
        '<div class="shore">' +
        back +
        iconButton(this.muted ? 'silent' : 'repeat') +
        '</div><div class="snapshots">' +
        this.photoGrid() +
        '</div><output hidden></output>'
      return
    }
    const images: Record<string, string> = {
      ...gearIcons,
      cottage,
      stories: shellIcon,
      guard: crest,
      album: art('heart'),
      reef: glyph(icons.home),
      sky:
        (this.night ?? (this.sunTime % 290 > 72 && this.sunTime % 290 < 218))
          ? gearIcons.daytime
          : gearIcons.night,
    }
    const tabs = [picture('clown'), gearIcons.camera, cottage]
    const tabBar = this.deckTabs.map((key, i) => button(key, tabs[i], 'pearl deckTool')).join('')
    const options = this.deckPage
    const path = steps
      .map((k, i) => {
        const graphic = k === 'garden' ? art('coral') : picture(k)
        return button(
          'chapter' + i,
          graphic + (p.has(k) ? '<i>' + art('badge') + '</i>' : ''),
          'pearl chapter' + (!p.finished && k === p.next ? ' shine' : ''),
        )
      })
      .join('')
    this.root.innerHTML =
      '<div class="shore">' +
      back +
      iconButton(this.muted ? 'silent' : 'repeat') +
      '</div><div class="locker"><div class="deckTabs" role="group" aria-label="Choose a page">' +
      tabBar +
      '</div><div class="deckTools" role="group" aria-label="' +
      names[this.deckTab] +
      '">' +
      (this.deckTab === 'animalsTab'
        ? path
        : options.map((id) => button(id, images[id], 'pearl deckTool gear-' + id)).join('')) +
      '</div>' +
      button('journey', art('shell0'), 'pearl deckTool gear-journey shine') +
      '</div><output hidden></output>'
    for (const tab of this.deckTabs) this.get(tab)!.setAttribute('aria-pressed', String(tab === this.deckTab))
    for (const id of ['camera', 'sub', 'sonar'])
      this.get(id)?.setAttribute('aria-pressed', String(g.tool === id))
  }
  private goSwim() {
    this.leavePrompt()
    this.deckMission = false
    this.mode = 'play'
    this.render()
    this.trail?.remind()
  }
  private startChapter(id: Chapter, local = false) {
    this.finishRoute()
    this.localTrip = local
    this.returningGarden = undefined
    this.leavePrompt()
    this.buddy.cancelRoute()
    this.buddy.school?.leave()
    this.invited = true
    this.buddy.peekUntil = 0
    this.advertised = true
    this.gear.goal = undefined
    this.wantGarden = id === 'garden'
    this.finalCue = false
    this.progress.remember(id, this.progress.checkpoints[id] ?? 0)
    if (id === 'garden') {
      this.goSwim()
      this.buddy.visitGarden()
      return
    }
    const stage = this.progress.checkpoints[id] ?? 0
    if (stage >= trails[id].length) {
      this.encounter(id)
      return
    }
    this.goSwim()
    this.waypoint(id, stage)
  }
  private encounter(id: TrailId) {
    this.leavePrompt()
    if (!this.muted) warmVoice(clips[wins[id]])
    this.field.begin(id)
    this.showClue = id === 'manta'
    this.hintTime = 7
    this.deckMission = false
    this.mode = 'mission'
    // The two reef stops already tested recognition. Show the skin change up close.
    if (id === 'octopus') {
      this.solve(this.field.correct)
      return
    }
    this.render()
    this.respond(this.field.line)
  }
  private missionScreen() {
    const field = this.field
    const targets = field.done
      ? ''
      : field.targets.map((i) => button('answer' + i, '<span aria-hidden="true">✦</span>', 'answer')).join('')
    const prize = rewards[steps.indexOf(field.chapter)]
    this.root.innerHTML =
      '<div class="shore">' +
      button('back', glyph('M6 6L18 18M18 6L6 18'), 'pearl') +
      button('deck', cottage, 'pearl base') +
      iconButton(this.muted ? 'silent' : 'repeat') +
      iconButton('pause') +
      '</div>' +
      targets +
      (field.done
        ? '<div class="won">' +
          button('deckReward', gearIcons[prize] + '<i>' + art('badge') + '</i>', 'pearl rewardGear') +
          button(
            'continue',
            this.finalCue || this.localTrip || this.progress.finished ? art('pip') : art('shell0'),
            'pearl shine',
          ) +
          '</div>'
        : '') +
      '<output hidden></output>'
    if (field.done)
      this.get('deckReward')!.setAttribute(
        'aria-label',
        this.progress.rank + ', ' + (prize === 'whale' ? names.cottage : names[prize]),
      )
    else
      for (const i of field.targets) {
        const correct = field.calling || i === field.correct
        this.get('answer' + i)!.setAttribute(
          'aria-label',
          field.calling
            ? 'Send out clicks'
            : correct
              ? {
                  clown: 'Sea anemone',
                  octopus: 'Camouflaged octopus',
                  dolphin: 'School of fish',
                  manta: 'Follow the manta ray',
                  whale: 'Mother humpback',
                }[field.chapter]
              : { clown: 'Rock', manta: 'Starfish', dolphin: 'Rock', whale: 'Sea turtle', octopus: 'Rock' }[
                  field.chapter
                ],
        )
      }
  }
  missionFrame(cam: T.PerspectiveCamera, dt: number) {
    const f = this.field
    const points = f.frame(cam, dt, this.muted, this.buddy.reduced)
    // The finale line plays once, when the mantas arrive at the lookout.
    if (f.done) return
    this.coach(dt, this.get('answer' + (f.calling ? 0 : f.correct)) ?? undefined, f.line)
    if (f.elapsed >= this.hintTime) this.showClue = true
    for (const i of f.targets) {
      const b = this.get('answer' + i)!,
        p = points[i]
      b.style.left = p.x * 100 + '%'
      b.style.top = (f.calling ? 0.37 : p.y) * 100 + '%'
      b.style.width = 'max(50px,' + p.size * 100 + 'vmin)'
      b.classList.toggle(
        'reveal',
        (this.showClue || this.muted || this.failed) && (f.calling || f.correct === i),
      )
    }
  }
  private solve(index: number) {
    const f = this.field,
      result = f.choose(index, this.muted)
    if (!result) return
    if (result === 'try') {
      this.showClue = true
      this.miss()
      return
    }
    this.showClue = false
    this.hintTime = f.elapsed + 6
    if (result === 'echo') {
      this.render()
      this.respond('questEcho')
      return
    }
    const earned = this.progress.earn(f.chapter)
    if (earned) this.current?.bud(f.chapter)
    this.finalCue = earned && this.progress.finished
    this.render()
    this.buddy.pip.react('twirl')
    this.burst(50, 52, 18)
    if (!this.muted) note(560, 1180, 0.38, 0.23)
    this.respond(wins[f.chapter])
  }
  private useTool() {
    const g = this.gear
    if (g.tool === 'camera') g.pending = true
    else if (g.tool === 'sonar') {
      this.unlocked = 'sonar'
      if (this.trail?.active) this.trail.hint = true
      g.ping = this.buddy.time
      if (!this.muted) echoClicks(false)
      const pulse = this.get('useTool')!
      pulse.classList.remove('pinging')
      void pulse.offsetWidth
      pulse.classList.add('pinging')
    } else if (g.tool === 'sub') {
      if (this.detour) this.finishRoute()
      g.tool = undefined
      this.render()
    }
  }
  afterRender(canvas: HTMLCanvasElement) {
    if (!this.gear.pending) return
    this.gear.pending = false
    this.buddy.pip.root.visible = true
    if (!this.swimming) return
    const id = this.gear.focus
    const first = id && !this.gear.collection[id]
    const photo = this.gear.capture(canvas)
    if (photo) {
      if (id) {
        this.unlocked = 'camera'
        const t = this.trail
        if (t?.animal?.id === id && !t.won && ['school', 'eyes', 'den', 'breach'].includes(t.stop.action))
          this.adventurePress('trail' + t.answer)
      }
      const img = document.createElement('img')
      img.src = photo
      img.alt = ''
      img.className = 'instant'
      if (id && first) {
        img.classList.add('firstPortrait')
        this.suggest(id)
        if (!this.buddy.reduced) this.burst(50, 41, 12)
        if (!this.muted) note(880, 1320, 0.28, 0.15, 0.15)
        if (friends.every((friend) => this.gear.collection[friend])) this.respond('questFinal')
      }
      this.root.append(img)
      img.onanimationend = () => img.remove()
      if (!this.muted) note(1000, 190, 0.12, 0.14)
      this.buddy.pip.react('wink')
    }
  }
  private adventurePress(id: string) {
    const g = this.gear,
      p = this.progress
    if (this.resumeMission && (id === 'play' || (this.mode === 'exit' && id === 'pip'))) {
      this.restoreMission()
      return true
    }
    if (this.swimming && id === 'haven' && g.tool) {
      this.finishRoute()
      this.detour = g.tool
      this.buddy.seeking = true
      this.buddy.swimToLookout(havens[g.tool])
      return true
    }
    if (this.swimming && this.detour && ['reef', 'guard', 'stories', 'lens', 'cottage', 'album'].includes(id))
      this.finishRoute()
    if (this.swimming && this.trail?.active) {
      const t = this.trail
      if (/^trail[0-3]$/.test(id)) {
        const result = t.choose(Number(id.slice(-1)), this.muted)
        if (!result) return true
        if (result === 'retry') {
          this.miss()
        } else {
          const n = this.get(id)!
          const rect = n.getBoundingClientRect()
          n.hidden = true
          this.burst(
            ((rect.x + rect.width / 2) * 100) / innerWidth,
            ((rect.y + rect.height / 2) * 100) / innerHeight,
            10,
          )
          this.buddy.pip.react('delight')
          if (!this.muted) note(510, 1080, 0.39, 0.16)
          if (result === 'solved') {
            // Ignore a hint queued on a miss if the swimmer already found the animal.
            this.afterReward = undefined
            if (!this.pending?.startsWith('win')) this.pending = undefined
            if (this.speaking && !this.speaking.startsWith('win')) this.voice.finishPhrase()
            if (!p.has(t.id!)) p.remember(t.id!, t.index + 1)
            this.trailButtons.forEach((n) => (n.hidden = true))
          }
        }
        return true
      }
      if (id === 'journey') {
        this.finishRoute()
        this.goSwim()
        return true
      }
      if (id === 'pip' || id === 'follow') {
        if (t.won) return true
        if (t.ready) {
          t.hint = true
          this.respond(t.line)
        } else if (this.buddy.following && id === 'follow') this.buddy.cancelRoute()
        else {
          t.remind()
          t.hint = true
          this.buddy.swimToLookout(t.stop)
        }
        return true
      }
      if (['reef', 'guard', 'stories', 'lens', 'cottage', 'album'].includes(id)) this.finishRoute()
    }
    if (
      this.onMission &&
      this.field.done &&
      this.finalCue &&
      ['continue', 'back', 'deckReward', 'deck'].includes(id)
    ) {
      if (id === 'deckReward') {
        const prize = rewards[steps.indexOf(this.field.chapter)]
        if (prize === 'suit') p.paint()
        if (prize === 'camera' || prize === 'sub' || prize === 'sonar') g.tool = prize
      }
      this.goSwim()
      this.parade()
      return true
    }
    if (this.onMission && this.field.done && id === 'deckReward') {
      const prize = rewards[steps.indexOf(this.field.chapter)]
      if (prize === 'suit') {
        p.paint()
        this.goSwim()
        if (!this.muted) note(450, 790, 0.2, 0.13)
      } else if (prize === 'whale') {
        this.goSwim()
        this.press('cottage')
      } else if (prize !== 'garden') this.equip(prize)
      return true
    }
    if ((this.swimming || this.onMission) && id === 'deck') {
      this.stop()
      this.deckMission = this.onMission
      this.mode = 'deck'
      this.deckTab = 'animalsTab'
      this.render()
      this.say(this.deckCue, false)
      return true
    }
    if (this.swimming && id === 'useTool') {
      this.useTool()
      return true
    }
    if (this.swimming && id === 'journey') {
      if (this.buddy.guardian?.active && !this.buddy.guardian.finished) this.say(this.gardenCue(), false)
      else if (this.buddy.headingToGarden) this.buddy.cancelRoute()
      else if (this.current?.close) this.startChapter(this.current.close, true)
      else if (p.finished) this.parade()
      else this.startChapter(p.next)
      return true
    }
    if (this.mode === 'photos') {
      this.stop()
      if (id === 'repeat' || id === 'silent') {
        this.say(typeof this.photo === 'string' ? lessons[this.photo][1] : 'questCamera', false)
        return true
      }
      if (id === 'back' && this.photo === -1) this.mode = 'deck'
      const subject = id.slice(6)
      if (id.startsWith('photo-') && isFriend(subject)) {
        if (!g.collection[subject]) {
          this.photo = -1
          this.finishRoute()
          this.equip('camera')
          this.buddy.fieldTrip(subject)
          g.goal = subject
          return true
        }
        this.photo = subject
        this.render()
        this.say(lessons[subject][1], false)
        return true
      }
      this.photo = id.startsWith('shot') ? Number(id.slice(4)) : -1
      this.render()
      return true
    }
    if (this.mode === 'deck') {
      if (this.deckTabs.includes(id) || id === 'repeat' || id === 'silent') {
        if (this.deckTabs.includes(id)) this.deckTab = id
        this.render()
        this.say(this.deckCue, false)
      } else if (this.deckMission && (id === 'back' || id === 'journey')) this.restoreMission()
      else if (id === 'back') {
        this.goSwim()
        if (this.buddy.guardian?.active && !this.buddy.guardian.finished) this.say(this.gardenCue(), false)
      } else if (id === 'gallery') {
        this.stop()
        this.photo = -1
        this.mode = 'photos'
        this.render()
        this.say('questCamera', false)
      } else if (id === 'journey') {
        this.goSwim()
        if (this.trail?.active) {
          if (!this.trail.ready && !this.buddy.following && !this.trail.won)
            this.buddy.swimToLookout(this.trail.stop)
          return true
        }
        if (p.finished) this.parade()
        else this.startChapter(p.next)
      } else if (id.startsWith('chapter')) {
        const i = Number(id.slice(7))
        if (steps[i]) this.startChapter(steps[i])
      } else if (id === 'suit') {
        p.paint()
        this.render()
        if (!this.muted) note(450, 790, 0.2, 0.13)
      } else if (id === 'sky') {
        this.night = !(this.night ?? Math.cos((this.sunTime * Math.PI) / 145) < 0)
        this.goSwim()
      } else if (id === 'sub' || id === 'camera' || id === 'sonar') {
        if (!this.deckKeys().includes(id)) return true
        if (g.tool !== id) this.equip(id)
        else {
          g.tool = undefined
          g.goal = g.focus = undefined
          this.goSwim()
        }
      } else if (this.deckKeys().includes(id)) {
        this.goSwim()
        this.press(id)
      }
      return true
    }
    if (!this.onMission) return false
    if (id === 'pause') {
      this.resumeMission = true
      this.mode = 'pause'
      this.render()
      this.say('paused')
    } else if (id === 'back' || (id === 'continue' && (this.progress.finished || this.localTrip))) {
      this.goSwim()
      if (id === 'continue' && this.localTrip) {
        this.returningGarden = this.field.chapter
        this.buddy.swimToPearl(gardens.find((site) => site.id === this.field.chapter)!.point)
      }
    } else if (id === 'continue') this.startChapter(p.next)
    else if (id === 'repeat' || id === 'silent') {
      this.render()
      this.say(this.missionCue, false)
    } else if (id.startsWith('answer')) this.solve(Number(id.slice(6)))
    return true
  }
  active = false
  buddy = new Companion((line) => {
    if (line === 'questReturn') {
      this.get('reef')?.classList.add('returnNow')
      this.respond(line)
      return
    }
    if (line === 'foundTurtle') {
      this.suggest('turtle')
      this.burst(50, 50, 15)
      this.respond(line)
    } else if (line === 'findTurtle' || line.startsWith('quest')) this.respond(line)
    else if (!this.speaking) this.say(line, false)
  })
  private page = 0
  private passport = new Passport()
  private sightings = new Sightings()
  oceanLife = new LivingOcean()
  house = new ReefHome()
  private returnHome = false
  private resumeHome = false
  private roomAspect = 0
  private giftCheck = 0
  get atHome() {
    return this.active && this.mode === 'room'
  }
  private recommended?: AnimalID
  private likedOnly = false
  private invited = this.oceanLife.saved.size > 0
  private resumeStudy = false
  private resumeOffset = 0
  private bookmark() {
    if (!this.watching) return
    this.resumeStudy = true
    if (this.speaking === lessons[this.oceanLife.id][1]) this.resumeOffset += this.voice.elapsed()
    else this.resumeOffset = Infinity
  }
  get watching() {
    return this.active && this.mode === 'watch'
  }
  // Picture menus, pause and the map only need one still frame behind their DOM.
  get still() {
    return (
      this.mode === 'deck' ||
      this.mode === 'photos' ||
      this.mode === 'pause' ||
      this.mode === 'map' ||
      this.mode === 'choices' ||
      this.mode === 'album' ||
      this.mode === 'tales'
    )
  }
  private ocean = false
  private camera?: T.PerspectiveCamera
  private lastSwimLine?: Line
  private hideCaption = 0
  private mouth = 0
  private portrait?: DOMRect
  get exploring() {
    return this.active && this.ocean && !this.watching
  }
  get swimming() {
    return this.active && this.ocean && this.mode === 'play'
  }
  private simple = false
  private hold = 0
  private savePreferences() {
    try {
      localStorage.setItem(
        comfortKey,
        JSON.stringify({
          gentle: this.buddy.reduced,
          caption: this.caption,
          muted: this.muted,
          simple: this.simple,
        }),
      )
    } catch {}
  }
  private releaseTouch() {
    clearTimeout(this.hold)
    this.pointer = -1
    this.buddy.cruising = false
    this.buddy.steer.set(0, 0)
    this.root.classList.remove('cruise')
  }
  private pointer = -1
  private mx = 0
  private my = 0
  private dragging = false
  private stripedFishAt(x: number, y: number) {
    const cam = this.camera,
      t = this.trail
    if (!cam || !this.swimming || !t.ready || t.won || t.id !== 'clown' || t.stop.action !== 'school')
      return false
    const match = (point: T.Vector3, r: number) => {
      const p = point.clone().project(cam)
      if (p.z < 0 || p.z >= 1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1) return false
      const radius = Math.max(
        24,
        (r * cam.projectionMatrix.elements[5] * innerHeight) / (2 * cam.position.distanceTo(point)),
      )
      return Math.hypot(((x - p.x) * innerWidth) / 2, ((y - p.y) * innerHeight) / 2) <= radius
    }
    return (
      this.buddy.reef?.spots.some((a) => a.id === 'clown' && a.body?.visible && match(a.point, a.r)) ||
      this.current?.guests.some((a) => a.id === 'clown' && a.body.visible && match(a.point, a.r)) ||
      (this.sanctuary.root?.visible && this.sanctuary.fish.some((a) => match(a.position, a.scale.x * 0.43)))
    )
  }
  private input() {
    const buddy = this.buddy
    buddy.onInterrupt = () => {
      if (this.gear) this.gear.goal = undefined
    }
    this.root.onpointerdown = (e) => {
      if (
        this.onMission &&
        this.field.done &&
        (this.field.chapter === 'manta' || this.field.chapter === 'octopus') &&
        !(e.target as Element).closest('button')
      ) {
        this.field.changeColor()
        this.field.glide((e.clientX * 2) / innerWidth - 1, 1 - (e.clientY * 2) / innerHeight)
        if (!buddy.reduced) this.burst((e.clientX * 100) / innerWidth, (e.clientY * 100) / innerHeight, 5)
        return
      }
      if (!this.swimming || (e.target as Element).closest('button,.paddle')) return
      if (this.pointer !== -1) return
      this.pointer = e.pointerId
      this.mx = e.clientX
      this.my = e.clientY
      this.dragging = false
      this.root.setPointerCapture(e.pointerId)
      // Hold still to glide. A quick drag keeps the familiar look gesture.
      this.hold = window.setTimeout(() => {
        if (
          this.pointer !== e.pointerId ||
          !this.swimming ||
          this.dragging ||
          buddy.guardian?.active ||
          buddy.school?.ready(buddy.time) ||
          buddy.stick.lengthSq()
        )
          return
        buddy.cancelRoute()
        buddy.cruising = true
        this.root.classList.add('cruise')
        const mark = this.root.querySelector<HTMLElement>('.wake')!
        mark.style.left = this.mx + 'px'
        mark.style.top = this.my + 'px'
      }, 460)
    }
    this.root.onpointermove = (e) => {
      buddy.look.set((2 * e.clientX) / innerWidth - 1, 1 - (2 * e.clientY) / innerHeight)
      if (!this.swimming || e.pointerId !== this.pointer) return
      const dx = e.clientX - this.mx,
        dy = e.clientY - this.my
      if (buddy.cruising) {
        const reach = Math.min(112, Math.min(innerHeight, innerWidth) * 0.23)
        buddy.steer.set(turn(dx, reach), turn(dy, reach))
        return
      }
      // Ignore small oscillations around the original contact. Summing every
      // movement would turn a steady but imperfect hold into an accidental look.
      if (!this.dragging && Math.hypot(dx, dy) <= 9) return
      if (!this.dragging) buddy.cancelRoute(false)
      this.dragging = true
      const factor = buddy.reduced ? 0.003 : 0.005
      buddy.yaw -= dx * factor
      buddy.pitch -= dy * factor
      this.mx = e.clientX
      this.my = e.clientY
    }
    this.root.onpointerup = (e) => {
      if (e.pointerId !== this.pointer) return
      const held = buddy.cruising
      this.releaseTouch()
      if (held || !this.swimming || this.dragging || !this.camera) return
      const x = (2 * e.clientX) / innerWidth - 1,
        y = 1 - (2 * e.clientY) / innerHeight
      this.burst((e.clientX * 100) / innerWidth, (e.clientY * 100) / innerHeight, 4)
      const visitor = buddy.following && this.visitors?.greet(this.camera, x, y)
      if (visitor) {
        this.suggest(visitor)
        buddy.pip.react('delight')
        if (!this.muted) note(510, 910, 0.28, 0.14)
        if (!buddy.reduced) this.burst((e.clientX * 100) / innerWidth, (e.clientY * 100) / innerHeight, 9)
        return
      }
      if (this.trail?.active) {
        if (this.stripedFishAt(x, y)) {
          this.press('trail' + this.trail.answer)
          return
        }
        if (!buddy.following && !this.trail.won) {
          this.trail.hint = true
          if (!this.trail.ready) {
            this.trail.remind()
            buddy.swimToLookout(this.trail.stop)
          }
        }
        return
      }
      const hit = buddy.guardian?.hit(this.camera, x, y, buddy.time)
      if (hit === 'visit') {
        this.press('guard')
        return
      }
      if (hit === 'fish' || hit === 'turtle') {
        buddy.pip.react('delight')
        this.respond(hit === 'fish' ? 'fishFact' : 'turtleFact')
        this.suggest(hit === 'fish' ? 'clown' : 'turtle')
        return
      }
      // A near miss shouldn't steer a small swimmer away from the rescue.
      if (buddy.guardian?.active && !buddy.guardian.finished) {
        if (buddy.guardian.ready(buddy.time) && !this.speaking) this.say(this.gardenCue(), false)
        return
      }
      const id = buddy.school?.pick(this.camera, x, y)
      if (id) {
        buddy.school!.trick(buddy.time, id)
        buddy.pip.react('wink')
        this.song(id, false)
        return
      }
      if (this.current && inReef(buddy.position) && !buddy.school?.remaining && !this.gear.goal) {
        const next = this.current.followFriend(this.camera, x, y)
        if (next) {
          if ('tool' in next) {
            this.finishRoute()
            this.detour = next.tool
            buddy.seeking = true
            buddy.swimToLookout(havens[next.tool])
            this.respond('letsSwim')
          } else buddy.swimToPearl(next.point)
          buddy.pip.react('delight')
          if (!this.muted) note(512, 890, 0.35, 0.14)
          return
        }
        const bed = this.current.pick(this.camera, x, y)
        if (bed) {
          if (this.current.close === bed.id) this.startChapter(bed.id, true)
          else buddy.swimToPearl(bed.point)
          return
        }
      }
      buddy.point(this.camera, x, y)
    }
    this.root.onpointercancel = this.root.onlostpointercapture = (e: PointerEvent) => {
      if (e.pointerId === this.pointer) this.releaseTouch()
    }
    window.addEventListener('keyup', (e) => buddy.keys.delete(e.code))
    window.addEventListener('resize', () => (this.portrait = undefined))
    window.addEventListener('blur', () => {
      this.releaseTouch()
      buddy.stop()
    })
  }
  private controls() {
    const paddle = this.root.querySelector<HTMLElement>('.paddle')
    if (!paddle) return
    const pip = this.get('pip')!
    pip.onpointerdown = (e) => pip.setPointerCapture(e.pointerId)
    const buddy = this.buddy
    paddle.onpointerdown = (e) => {
      if (paddle.onpointermove) return
      if (buddy.cruising) this.releaseTouch()
      paddle.setPointerCapture(e.pointerId)
      const rect = paddle.getBoundingClientRect()
      const move = (q: PointerEvent) => {
        if (q.pointerId !== e.pointerId) return
        buddy.stick
          .set(q.clientX - rect.x - rect.width / 2, q.clientY - rect.y - rect.height / 2)
          .divideScalar(rect.width * 0.36)
          .clampLength(0, 1)
        const v = buddy.stick
        v.setLength(paddlePower(v.length()))
        paddle.firstElementChild!.setAttribute(
          'style',
          'transform:translate(' + v.x * 68 + '%,' + v.y * 68 + '%)',
        )
      }
      paddle.onpointermove = move
      move(e)
      paddle.onlostpointercapture = () => {
        paddle.onpointermove = null
        buddy.stick.set(0, 0)
        paddle.firstElementChild!.removeAttribute('style')
      }
    }
    for (const [id, key] of [
      ['up', 'Space'],
      ['down', 'KeyC'],
    ]) {
      const b = this.get(id)!
      b.onpointerdown = (e) => {
        b.setPointerCapture(e.pointerId)
        buddy.keys.add(key)
      }
      b.onlostpointercapture = () => buddy.keys.delete(key)
    }
  }
  draw(gpu: T.WebGLRenderer, dt: number, t: number) {
    const b = this.get('pip')
    if (this.swimming || !b) return
    if (!this.portrait) {
      const rect = b.getBoundingClientRect()
      this.portrait = new DOMRect(
        rect.x + (rect.width - b.offsetWidth) / 2,
        rect.y + (rect.height - b.offsetHeight) / 2,
        b.offsetWidth,
        b.offsetHeight,
      )
    }
    this.buddy.frame(gpu, this.portrait, dt, t, this.mouth)
  }
  follow(cam: T.PerspectiveCamera, dt: number) {
    this.camera = cam
    const buddy = this.buddy
    buddy.quiet = this.muted
    this.sunTime += dt
    // Passing a rescue trigger at a hidden habitat must not cover the
    // animal with bubbles. A deliberate rescue from the map still works.
    buddy.observingHabitat =
      !!this.gear.tool && Object.values(havens).some((site) => cam.position.distanceToSquared(site.view) < 16)
    buddy.tick(cam, dt, this.mouth)
    this.sanctuary.update(this.progress, cam.position, this.sunTime, this.day)
    if (!this.current) {
      this.current = new PearlCurrent()
      buddy.sea.add(this.current.root)
    }
    this.visitors ??= new Visitors()
    this.visitors.frame(
      buddy.sea,
      cam,
      dt,
      buddy.following && !this.gear.goal,
      this.day < 0.69 || this.rain > 0.4,
      buddy.reduced,
    )
    const guidedHaven = this.detour
    if (this.travelFrame(cam, dt)) return
    const passing = this.current.passing(buddy.time)
    if (passing !== (this.root.dataset.parade === 'passing'))
      this.root.dataset.parade = passing ? 'passing' : ''
    const canTravel = !buddy.seeking && !buddy.following && !buddy.guardian?.active && !this.gear.goal
    const free = canTravel && !buddy.school?.remaining
    const bloom = this.current.frame(
      cam,
      this.progress,
      dt,
      buddy.time,
      buddy.reduced,
      free,
      this.detour ? havens[this.detour].point : buddy.pearlDestination,
    )
    const subject = this.trail.animal
    const tool = this.gear.tool,
      found = this.progress.revealed
    const key =
      guidedHaven ??
      (tool && (tool === 'sub' || this.unlocked === tool || found.includes(tool)) ? tool : undefined)
    this.sanctuaries.update(cam.position, buddy.time, found, key)
    const prompt = this.get('haven')
    if (prompt) prompt.hidden = true
    if (key && canTravel && !passing) {
      const site = havens[key],
        near = cam.position.distanceTo(site.point) < 5
      if (prompt) prompt.hidden = near
      if (near && !found.includes(key)) {
        found.push(key)
        this.progress.save()
        buddy.pip.react('twirl')
        this.respond(({ otter: 'havenOtter', jelly: 'havenJelly', turtle: 'havenTurtle' } as const)[site.id])
        this.suggest(site.id)
        if (!this.muted) note(450, 930, 0.6, 0.2)
      }
    }
    buddy.visitors = [
      ...this.current.guests,
      ...this.current.visitors,
      ...this.sanctuaries.visitors,
      ...this.visitors.targets,
    ]
    if (subject) buddy.visitors.unshift(subject)
    const here = this.current.close
    if (this.returningGarden && !buddy.following) {
      if (here === this.returningGarden && !this.progress.finished && free) this.respond('gardenGrew')
      this.returningGarden = undefined
    }
    buddy.lead = this.trail.active
      ? this.trail.ready
        ? undefined
        : this.trail.stop.point
      : free && here
        ? this.progress.has(here)
          ? this.current.onward(this.progress, buddy.yaw)?.point
          : gardens.find((g) => g.id === here)?.point
        : undefined
    if (bloom) {
      buddy.pip.react('delight')
      if (!this.muted) note(390, 810, 0.48, 0.22)
      if (!this.progress.has(bloom)) {
        this.invited = true
        this.respond('gardenHere')
      }
    }
    if (this.gear.tool === 'camera') {
      this.gear.aim(cam, buddy, this.root.querySelector('.photoMark')!)
      // Omit Pip only for a wildlife exposure. Ordinary snapshots can still include Pip.
      if (this.gear.focus && this.gear.pending) buddy.pip.root.visible = false
      const shutter = this.get('useTool')!
      const target = this.gear.goal ?? this.gear.focus
      if (shutter.dataset.subject !== (target ?? '')) {
        shutter.dataset.subject = target ?? ''
        shutter.innerHTML = gearIcons.camera + (target ? '<i>' + picture(target) + '</i>' : '')
      }
      // A passing glimpse during a guided turn can disappear before a tap.
      // Keep the shutter usable, but only prompt once Pip finishes framing.
      const settled = !this.gear.goal || !buddy.following
      shutter.classList.toggle('readyShot', settled && !!this.gear.focus && this.gear.focus === target)
    }
    if (this.gear.tool === 'sonar') this.gear.scan(cam, buddy, this.root.querySelector('.sonarDots')!)
    const garden = buddy.guardian!
    if (this.wantGarden && garden.active) {
      this.wantGarden = false
      if (garden.finished) {
        if (!this.progress.has('garden')) {
          this.progress.earn('garden')
          if (this.progress.finished) this.gardenDelay = buddy.time + 4.2
          this.nextNudge = buddy.time + 9
          this.respond('winGarden')
          buddy.pip.react('twirl')
        } else {
          garden.replay(buddy.time + 0.5)
          this.say('questGarden', false)
        }
      }
    }
    if (
      garden.active &&
      garden.finished &&
      !this.progress.finished &&
      buddy.time > this.nextNudge &&
      !this.speaking &&
      !this.simple
    ) {
      this.showQuestHint()
      this.nextNudge = buddy.time + 120
    }
    const mission = this.get('journey')!
    if (
      this.gardenDelay &&
      this.progress.finale &&
      buddy.time >= this.gardenDelay &&
      garden.active &&
      garden.finished
    ) {
      this.gardenDelay = 0
      this.parade()
    }
    const local = this.current.close
    if (this.trail.active) {
      if (mission.dataset.garden !== 'trail') {
        mission.dataset.garden = 'trail'
        mission.innerHTML = glyph('M6 6L18 18M18 6L6 18')
        mission.setAttribute('aria-label', 'Leave animal trail')
        mission.classList.remove('shine')
      }
    } else if ((mission.dataset.garden || undefined) !== local) {
      mission.dataset.garden = local ?? ''
      mission.innerHTML = local ? (local === 'garden' ? art('coral') : picture(local)) : art('shell0')
      mission.classList.toggle('shine', local ? !this.progress.has(local) : !this.progress.finished)
      mission.setAttribute('aria-label', local ? names['chapter' + steps.indexOf(local)] : names.journey)
    }
    mission.classList.toggle(
      'busy',
      !!(this.gear.goal || buddy.following || buddy.school?.remaining || (garden.active && !garden.finished)),
    )
    if (
      buddy.time > this.nextNudge &&
      !this.speaking &&
      !buddy.moving &&
      !this.gear.goal &&
      !local &&
      !buddy.seeking &&
      !this.current.showing(buddy.time) &&
      !buddy.following &&
      !garden.active &&
      !buddy.school?.remaining &&
      !this.simple
    ) {
      this.nextNudge = buddy.time + 75
      buddy.pip.react('look')
      if (!this.advertised && !this.progress.finished) this.showQuestHint()
      else if (this.progress.completed && !buddy.reduced) {
        buddy.peekUntil = buddy.time + 11
        this.say('helloHint', false)
      }
    }
    const arrived = this.passport.check(cam.position)
    if (arrived) {
      this.page = pages.findIndex((list) => list.includes(arrived.id)) + 1
      if (!buddy.reduced) this.burst(50, 36, 13)
      buddy.pip.react('delight')
      if (!this.muted) {
        note(523, 784, 0.35, 0.14)
        note(784, 1046, 0.48, 0.14, 0.17)
      }
    }
    this.rescue(cam, dt)
    this.gardenControls(cam)
    if (!this.trail.active) {
      const help = garden.active && !garden.finished && garden.ready(buddy.time)
      this.coach(
        dt,
        help ? this.care?.find((n) => !n.hidden) : undefined,
        help ? this.gardenCue() : undefined,
      )
    }
    if (buddy.time >= this.giftCheck) {
      this.giftCheck = buddy.time + 0.65
      this.get('deck')!.classList.toggle('newGift', this.house.hasGift(this.discoveries()))
    }
    this.spotLife(cam, dt)
    const guide = this.get('follow')!
    if (guide.getAttribute('aria-pressed') !== String(buddy.following)) {
      guide.setAttribute('aria-pressed', String(buddy.following))
      guide.setAttribute('aria-label', buddy.following ? 'Stop following Pip' : names.follow)
    }
    guide.classList.toggle(
      'shine',
      (this.progress.finished && buddy.offering && !buddy.found && !this.gear.tool) ||
        (!!local && this.progress.has(local) && !this.progress.blooming) ||
        (this.trail.active && !this.trail.ready && !buddy.following),
    )
    const b = this.get('pip')!,
      p = buddy.pip.root
    b.classList.toggle('findPip', buddy.time < buddy.peekUntil)
    const spot = p.position.clone().project(cam)
    const width =
      (innerHeight * cam.projectionMatrix.elements[5] * p.scale.x * 1.27) /
      Math.max(0.4, p.position.distanceTo(cam.position))
    b.hidden = spot.z >= 1 || spot.z < 0 || Math.abs(spot.x) > 1.1 || Math.abs(spot.y) > 1.1
    b.style.cssText =
      'left:' +
      (spot.x + 1) * 50 +
      '%;top:' +
      (1 - spot.y) * 50 +
      '%;width:' +
      width +
      'px;height:' +
      width +
      'px'
  }
  private spotLife(cam: T.PerspectiveCamera, dt: number) {
    const b = this.buddy
    if (this.sightings.saved.size === behaviors.length) return
    if (b.following || b.school?.remaining) {
      this.sightings.clearFocus()
      return
    }
    const active: Record<Behavior, T.Vector3 | undefined> = {
      clown: b.reef?.hiding,
      dolphin: b.islands?.pursuit,
      horse: b.islands?.feeding,
      manta: b.reef?.filtering,
      octopus: b.coast?.active.octopus,
      otter: b.coast?.active.otter,
      whale: b.coast?.active.whale,
    }
    for (const id of behaviors) {
      const point = active[id]
      if (!this.sightings.watch(id, point, cam, dt) || !point) continue
      this.suggest(id)
      b.pip.react('delight')
      if (!this.muted) {
        note(740, 988, 0.25, 0.15)
        note(1109, 1480, 0.49, 0.13, 0.16)
      }
      const r = this.get('lens')!.getBoundingClientRect()
      const pos = point.clone().project(cam)
      const x = (0.5 + pos.x * 0.5) * innerWidth,
        y = Math.max(94, (0.5 - pos.y * 0.5) * innerHeight - 62)
      if (!b.reduced) this.burst((x / innerWidth) * 100, (y / innerHeight) * 100, 8)
      const award = document.createElement('span')
      award.className = 'keepsake sighting'
      award.innerHTML = art('shell0')
      award.style.cssText =
        'left:' +
        x +
        'px;top:' +
        y +
        'px;--dx:' +
        (r.x + r.width / 2 - x) +
        'px;--dy:' +
        (r.y + r.height / 2 - y) +
        'px'
      this.root.append(award)
      award.onanimationend = () => award.remove()
      break
    }
  }
  private voice = voiceChannel()
  private root = document.createElement('div')
  book = new Storybook()
  get inStory() {
    return this.active && this.mode === 'tale'
  }
  private storyOrigin: 'room' | 'play' = 'play'
  private resumeBook?: 'tales' | 'tale'
  private mode:
    | 'deck'
    | 'photos'
    | 'mission'
    | 'tales'
    | 'tale'
    | 'room'
    | 'watch'
    | 'choices'
    | 'map'
    | 'album'
    | 'ready'
    | 'play'
    | 'pause'
    | 'exit' = 'ready'
  private caption = false
  private muted = false
  private failed = false
  private hintAt = 0
  private timer = 0
  private explained = false
  private speaking?: Line
  private pending?: Line
  private afterReward?: Line
  private focus = -1
  private padDown = false
  constructor(
    launch: () => void,
    private leave: () => void,
    private model: boolean,
  ) {
    document.body.insertAdjacentHTML('beforeend', drawings)
    this.trail.root.visible = false
    this.buddy.sea.add(this.sanctuary.root, this.trail.root, this.sanctuaries.root)
    this.field.root.visible = false
    this.input()
    this.buddy.onLand = (id, watch) => this.arrive(id, watch)
    this.buddy.onStudy = (id) => {
      if (isFriend(id)) this.suggest(id)
      if (isNewcomer(id)) this.respond(lessons[id][1])
      if (id === 'manta' && !this.speaking && !this.buddy.school?.remaining) this.say('learnManta', false)
    }
    const saved = preferences(this.buddy.reduced)
    this.caption = saved.caption
    this.muted = saved.muted
    this.simple = saved.simple
    this.buddy.reduced = saved.gentle
    this.root.id = 'little'
    this.root.classList.toggle('model', this.model)
    this.root.hidden = true
    document.body.append(this.root)
    for (const id of ['pipLaunch', 'pipMenu']) {
      const b = document.getElementById(id)!
      b.innerHTML = art('pip') + (id === 'pipMenu' ? 'Play with Pip' : '')
      b.onclick = launch
    }
    this.root.onclick = (e) => {
      const b = (e.target as Element).closest<HTMLButtonElement>('[data-pip]')
      if (!b) return
      const id = b.dataset.pip!
      if (
        id.startsWith('trail') &&
        e.detail &&
        this.stripedFishAt((e.clientX * 2) / innerWidth - 1, 1 - (e.clientY * 2) / innerHeight)
      )
        this.press('trail' + this.trail.answer)
      else this.press(id)
    }
    document.addEventListener('visibilitychange', () => {
      if (!this.active || !document.hidden) return
      if (this.onMission || (this.deckMission && (this.mode === 'deck' || this.mode === 'photos')))
        this.resumeMission = true
      this.bookmark()
      this.stop()
      if (this.mode === 'tales' || this.mode === 'tale') this.resumeBook = this.mode
      if (this.atHome) this.resumeHome = true
      if (this.mode !== 'ready') this.mode = 'pause'
      this.render()
      ambient(0, 0, 0)
    })
  }
  start(direct = false) {
    this.recommended = undefined
    this.coach(0)
    this.deckMission = this.resumeMission = this.advertised = this.wantGarden = false
    this.gear.tool = undefined
    this.gear.goal = this.gear.focus = undefined
    this.night = undefined
    this.sunTime = 0
    this.weatherShift = Math.random() * 1.4 - 0.7
    this.visitors?.reset()
    this.nextNudge = 35
    this.resumeBook = undefined
    this.resumeStudy = this.resumeHome = this.returnHome = false
    this.page = 0
    this.likedOnly = false
    this.finishRoute()
    this.buddy.reset()
    this.ocean = false
    this.lastSwimLine = undefined
    this.active = true
    this.explained = false
    this.mode = direct ? 'ready' : 'play'
    this.root.hidden = false
    this.render()
    if (!direct) {
      if (!this.muted) startAudio(0.24)
      else releaseAudio()
      this.say('hello')
    }
  }
  private stop() {
    clearTimeout(this.timer)
    clearTimeout(this.hideCaption)
    this.hintAt = 0
    this.pending = this.afterReward = undefined
    this.speaking = undefined
    this.voice.stop()
    this.root.style.removeProperty('--talk')
  }
  // Let the final word carry across the automatic cut to the close-up.
  // Keep the earned animal fact on Continue, even if it has not started yet.
  private leavePrompt() {
    if (this.pending?.startsWith('win')) {
      this.afterReward = undefined
      return
    }
    if (this.speaking?.startsWith('win')) {
      this.pending = undefined
      return
    }
    this.pending = this.afterReward = undefined
    if (this.speaking) this.voice.finishPhrase()
  }
  // Keep one pending cue. Pause, exit and mute can still interrupt immediately.
  private respond(line: Line) {
    if (!this.speaking) {
      this.say(line)
      return
    }
    if (this.pending === line || this.speaking === line) return
    if (this.pending?.startsWith('win')) {
      // A fast Continue may arrive before the reward recording has begun.
      // Keep the next instruction behind it, unless the player has already won again.
      if (!line.startsWith('win')) {
        this.afterReward = line
        return
      }
    }
    this.afterReward = undefined
    const first = !this.pending
    this.pending = line
    if (first && !this.speaking.startsWith('win')) this.voice.finishPhrase()
  }
  private refreshCaption() {
    if (!this.speaking) return
    const output = this.root.querySelector('output')
    if (output) {
      output.textContent = lines[this.speaking]
      output.hidden = !(this.caption || this.failed || this.muted)
    }
  }
  private say(line: Line, hint = true, offset = 0) {
    this.stop()
    const text = this.root.querySelector('output')!
    if (this.swimming) this.lastSwimLine = line
    text.textContent = lines[line]
    text.hidden = !(this.caption || this.failed || this.muted)
    const end = (ok: boolean) => {
      this.speaking = undefined
      if (this.pending) {
        const next = this.pending,
          after = this.afterReward
        this.say(next)
        if (after && this.speaking) this.pending = after
        return
      }
      this.root.style.removeProperty('--talk')
      const output = this.root.querySelector('output') ?? text
      this.failed = !ok
      if (!ok) {
        output.hidden = false
      }
      if (hint && this.mode === 'play' && !this.ocean) this.hintAt = performance.now() + 8500
      if (this.swimming || this.atHome) {
        this.hideCaption = window.setTimeout(() => (output.hidden = true), this.muted ? 3900 : 1100)
      }
      if (line === 'hello' && !this.ocean && this.mode === 'play' && ok && !this.muted && !this.explained) {
        this.explained = true
        this.timer = window.setTimeout(() => this.say('help'), 1250)
      }
    }
    if (this.muted) {
      end(true)
      return
    }
    this.get('repeat')?.classList.toggle('shine', line === 'help')
    if (line === 'story0') for (const k of ['story1', 'story5', 'story9'] as const) warmVoice(clips[k])
    if (this.inStory && !this.book.done && line === this.book.line)
      warmVoice(clips[('story' + (Number(line.slice(5)) + 1)) as Line])
    if (line === 'friends') warmVoice(clips.findTurtle)
    if (line === 'questIntro' || line === 'questAgain' || line.startsWith('win'))
      warmVoice(clips[instructions[this.progress.next]])
    const delay = 0.075
    this.speaking = line
    void this.voice.play(
      line,
      clips[line],
      end,
      delay,
      offset ? [offset, Infinity] : segments[line],
      offset ? undefined : breaksFor(line),
    )
  }
  private get entries() {
    return this.oceanLife.list(this.likedOnly)
  }
  private get options() {
    if (this.mode === 'deck') return [...this.deckTabs, ...this.deckPage, 'journey', 'back']
    if (this.mode === 'photos')
      return this.photo !== -1
        ? ['gallery', 'back']
        : [...friends.map((id) => 'photo-' + id), ...this.gear.photos.map((_, i) => 'shot' + i), 'back']
    if (this.onMission)
      return this.field.done
        ? ['continue', 'deckReward', 'back']
        : [...this.field.targets.map((i) => 'answer' + i), 'back']
    if (this.mode === 'tales') return [...tales.map((k) => 'tale-' + k), 'back']
    if (this.inStory)
      return this.book.done ? ['another', 'storySwim', 'again', 'back'] : ['storyAction', 'back']
    if (this.atHome) return ['window', 'visitor', ...furniture, 'stories', 'back']
    if (this.mode === 'choices')
      return [
        ...this.entries.map((id) => 'learn-' + id),
        ...(this.oceanLife.favorites.size ? ['filter'] : []),
        'back',
      ]
    if (this.watching)
      return [
        'action',
        'spin',
        'favorite',
        'habitat',
        'pip',
        'pause',
        this.muted ? 'silent' : 'repeat',
        'choices',
        'back',
        ...(this.oceanLife.saved.has(this.oceanLife.id) && this.entries.length > 1 ? ['next'] : []),
      ]
    if (this.mode === 'map')
      return [
        ...(this.page ? pages[this.page - 1].map((n) => 'port' + n) : places),
        ...tabIcons.map((_, i) => 'page' + i),
        'back',
      ]
    if (this.mode === 'album') return [...stops, 'back']
    if (this.mode === 'ready') return ['pip']
    if (this.mode === 'pause')
      return ['play', 'gentle', 'simple', this.muted ? 'silent' : 'mute', 'captions', 'home']
    if (this.mode === 'exit') return ['pip', 'home']
    return ['pip']
  }
  private get prompt(): Line {
    return this.mode === 'pause' ? 'paused' : this.mode === 'exit' ? 'exit' : 'hello'
  }
  private discovery: Visit = (id, fresh, point) => {
    if (isFriend(id)) this.suggest(id)
    const album = this.get('album')
    if (!album || !this.camera) return
    const spot = point.clone().project(this.camera)
    const x = Math.max(12, Math.min(88, 50 + 50 * spot.x))
    const y = Math.max(18, Math.min(76, 40 - 50 * spot.y))
    const total = this.buddy.reef!.hearts.saved.size
    album.setAttribute('aria-label', this.heartLabel())
    if (fresh) {
      this.burst(x, y, total === stops.length ? 24 : 11)
      album.classList.add('shine')
      if (total === stops.length) album.classList.add('complete')
    }
    const heart = document.createElement('span')
    heart.className = 'keepsake'
    heart.setAttribute('aria-hidden', 'true')
    heart.innerHTML = art('heart')
    const box = album.getBoundingClientRect()
    heart.style.cssText =
      'left:' +
      x +
      '%;top:' +
      y +
      '%;--dx:' +
      (box.left + box.width / 2 - (innerWidth * x) / 100) +
      'px;--dy:' +
      (box.top + box.height / 2 - (innerHeight * y) / 100) +
      'px'
    this.root.append(heart)
    heart.onanimationend = () => heart.remove()
  }
  private heartLabel() {
    return 'Reef friends, ' + this.buddy.reef!.hearts.saved.size + ' of ' + stops.length + ' hearts'
  }
  private arrive(id: Place, watch = false) {
    if (id === 'forest' || id === 'lagoon' || id === 'rainbow' || id === 'cave')
      this.suggest(
        id === 'forest' ? 'horse' : id === 'lagoon' ? 'dolphin' : id === 'rainbow' ? 'coral' : 'jelly',
      )
    const islands = this.buddy.islands!
    const school = this.buddy.school!
    if (this.gear.tool === 'camera' && this.gear.goal && this.gear.goal === this.recommended) {
      islands.play(id, this.buddy.time, true)
      islands.celebrate(id, this.buddy.time)
      return
    }
    if (watch && (id === 'lagoon' || id === 'forest')) {
      // Let the animal finish its behavior without rescue bubbles covering it.
      islands.play(id, this.buddy.time, true)
      islands.celebrate(id, this.buddy.time)
      this.respond(id === 'lagoon' ? 'learnDolphin' : 'learnHorse')
      return
    }
    if (school.site === id && (school.remaining || !school.canReplay(this.buddy.time))) return
    school.begin(id, this.buddy.time)
    if (!islands.play(id, this.buddy.time, this.muted)) return
    this.buddy.offering = false
    const map = this.get('map')
    if (!map) return
    this.buddy.pip.react(id === 'forest' ? 'wink' : 'twirl')
    this.burst(50, 49, islands.visited.size === 5 ? 26 : 13)
    map.classList.add('shine')
    const token = document.createElement('span')
    token.className = 'keepsake stamp'
    token.innerHTML = art('badge')
    token.setAttribute('aria-hidden', 'true')
    const r = map.getBoundingClientRect()
    token.style.cssText =
      'left:50%;top:40%;--dx:' +
      (r.left + r.width / 2 - innerWidth * 0.5) +
      'px;--dy:' +
      (r.top + r.height / 2 - innerHeight * 0.4) +
      'px'
    this.root.append(token)
    token.onanimationend = () => token.remove()
  }
  private gardenCue(): Line {
    return (['questGarden', 'questNet', 'questPlant', 'winGarden'] as const)[this.buddy.guardian!.stage]
  }
  private care: HTMLButtonElement[] = []
  private gardenControls(cam: T.PerspectiveCamera) {
    const { guardian: g, time, headingToGarden, following, school } = this.buddy
    if (!g) return
    const shield = this.get('guard')!
    const label = headingToGarden
      ? 'Stop swimming to Ocean Guardian'
      : g.finished
        ? 'Visit restored coral garden'
        : names.guard
    if (shield.getAttribute('aria-label') !== label) shield.setAttribute('aria-label', label)
    shield.classList.toggle('helping', g.active || headingToGarden)
    shield.classList.toggle('restored', g.finished)
    shield.classList.toggle(
      'shine',
      !g.finished && !g.active && !following && !school?.remaining && time > 2.4,
    )
    const retry = this.get('retryGarden')!
    retry.hidden = !(g.finished && g.ready(time))
    const slots = g.slots(cam, time)
    for (const [i, b] of this.care.entries()) {
      const slot = slots.find((s) => s.id === i)
      b.hidden = !slot
      if (!slot) continue
      b.style.left = slot.x * 100 + '%'
      b.style.top = slot.y * 100 + '%'
      b.style.width = 'max(44px,' + slot.d * 100 + 'vmin)'
    }
  }
  private helpGarden(index: number) {
    const b = this.buddy,
      g = b.guardian!
    const result = g.help(index, b.time)
    if (!result) return
    const node = this.care[index]
    const r = node.getBoundingClientRect()
    node.hidden = true
    if (!b.reduced)
      this.burst(
        ((r.x + r.width / 2) * 100) / innerWidth,
        ((r.y + r.height / 2) * 100) / innerHeight,
        result.advanced ? 18 : 7,
      )
    b.pip.react(result.advanced ? 'twirl' : 'delight')
    if (!this.muted) {
      const tone = [523, 659, 784][index % 3]
      note(tone * 0.7, tone * 1.5, 0.26, 0.22)
      if (result.advanced)
        for (const [j, f] of (g.finished ? [523, 659, 784, 1046, 1318, 1568] : [659, 880, 1108]).entries())
          note(f, f * 1.001, 0.68, 0.18, j * 0.15)
    }
    if (result.advanced) {
      if (result.stage === 1) this.respond('questNet')
      if (result.stage === 2) this.respond('questPlant')
      if (result.stage === 3) {
        if (this.progress.earn('garden')) {
          this.nextNudge = b.time + 10
          if (this.progress.finished) this.gardenDelay = b.time + 4.2
        }
        this.respond('winGarden')
        this.suggest('coral')
        if (!b.reduced) this.burst(50, 40, 25)
      }
    }
  }
  private rings: HTMLButtonElement[] = []
  private rescue(cam: T.PerspectiveCamera, dt: number) {
    const { school, time, reduced, following } = this.buddy
    if (!school) return
    const slots = school.update(cam, time, dt, reduced, following)
    for (const [i, b] of this.rings.entries()) {
      const slot = slots[i]
      b.hidden = !slot || !school.trapped(i)
      if (!b.hidden) {
        b.style.left = slot.x * 100 + '%'
        b.style.top = slot.y * 100 + '%'
        b.style.width = slot.d * 100 + 'vmin'
      }
    }
    const cue = school.prompt(time)
    if (cue) this.respond(cue)
    this.get('map')!.classList.toggle(
      'shine',
      !this.buddy.guardian?.active &&
        !following &&
        !school.remaining &&
        this.progress.finished &&
        !this.gear.tool &&
        time > 3 &&
        school.saved.size < places.length,
    )
  }
  private song(id: Place, finish: boolean) {
    if (this.muted) return
    const pitches = [523, 587, 659, 784, 880]
    const freq = pitches[places.indexOf(id)]
    if (finish) {
      const choir = places.filter((k) => this.buddy.school!.saved.has(k))
      const melody = [392, ...choir.map((k) => pitches[places.indexOf(k)]), 1046]
      if (choir.length === places.length) melody.push(1318, 1568, 2093)
      melody.forEach((f, i) => note(f, f, 1.1, 0.24, i * 0.147))
    } else {
      note(freq, freq, 0.81, 0.3)
      note(2 * freq, 2 * freq, 0.44, 0.09)
    }
  }
  private free(i: number) {
    const { school, time, pip } = this.buddy
    const result = school!.pop(i, time)
    if (!result) return
    const { id, left, fresh } = result
    const b = this.rings[i],
      rect = b.getBoundingClientRect()
    b.hidden = true
    const x = ((rect.left + rect.width / 2) * 100) / innerWidth,
      y = ((rect.top + rect.height / 2) * 100) / innerHeight
    this.burst(x, y, left ? 10 : 22)
    if (!this.muted) note(410, 1260 + 220 * (2 - left), 0.13, 0.27, 0, x / 50 - 1)
    pip.react(left ? 'delight' : 'twirl')
    if (left) {
      this.respond(left === 2 ? 'two' : 'one')
      return
    }
    this.buddy.islands!.celebrate(id, time)
    this.song(id, true)
    this.respond('sound')
    const badge = document.createElement('span')
    badge.className = 'keepsake catch'
    badge.innerHTML = fishBadge(id)
    const r = this.get('map')!.getBoundingClientRect()
    badge.style.cssText =
      'left:' +
      x +
      '%;top:' +
      y +
      '%;--dx:' +
      (r.left + r.width / 2 - (innerWidth * x) / 100) +
      'px;--dy:' +
      (r.top + r.height / 2 - (innerHeight * y) / 100) +
      'px'
    this.root.append(badge)
    badge.onanimationend = () => badge.remove()
    if (fresh && school!.saved.size === places.length)
      for (const col of [16, 39, 62, 85]) this.burst(col, 36, 10)
  }
  private chart() {
    const tabs =
      '<div class="seas">' +
      tabIcons
        .map((id, i) => button('page' + i, portArt(id), 'pearl' + (this.page === i ? ' current' : '')))
        .join('') +
      '</div>'
    const close = '<div class="shore">' + button('back', glyph('M6 6L18 18M18 6L6 18'), 'pearl') + '</div>'
    if (this.page) {
      const stops = pages[this.page - 1]
      const next = stops.find((id) => !this.passport.visited.has(id))
      const pictures = stops.map((id) => {
        const seen = this.passport.visited.has(id)
        return button(
          'port' + id,
          portArt(id) + '<i>' + art('badge') + '</i>',
          'orb memory' + (seen ? ' met' : '') + (id === next ? ' shine' : ''),
        )
      })
      this.root.innerHTML =
        close + '<div class="crossings">' + pictures.join('') + '</div>' + tabs + '<output hidden></output>'
      for (const id of stops)
        if (this.passport.visited.has(id))
          this.get('port' + id)!.setAttribute('aria-label', names['port' + id] + ', visited')
      this.get('page' + this.page)!.setAttribute('aria-current', 'page')
      return
    }
    const known = this.buddy.islands!.visited
    const saved = this.buddy.school!.saved
    const next = places.find((k) => !saved.has(k))
    const pictures = places.map((k) =>
      button(
        k,
        art(k) +
          '<i>' +
          art('badge') +
          '</i><span class="fishpin' +
          (saved.has(k) ? ' won' : '') +
          '">' +
          fishBadge(k) +
          '</span>',
        'orb port' + (known.has(k) ? ' stamped' : '') + (next === k ? ' shine' : ''),
      ),
    )
    this.root.innerHTML =
      close +
      '<div class="chart"><svg class="course" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M19 19Q4 51 19 81T50 50T81 19Q96 51 81 81T50 50T19 19Z" fill="none" stroke="#ffefa8" stroke-width="1.25" stroke-linecap="round" stroke-dasharray=".1 3.3"/></svg>' +
      pictures.join('') +
      '</div>' +
      tabs +
      '<output hidden></output>'
    this.get('page0')!.setAttribute('aria-current', 'page')
    for (const k of places)
      if (known.has(k))
        this.get(k)!.setAttribute(
          'aria-label',
          names[k] + ', star earned' + (saved.has(k) ? ', fish rescued' : ''),
        )
  }
  private album() {
    const saved = this.buddy.reef!.hearts.saved
    const pictures = stops.map((id) => {
      const known = saved.has(id)
      return button(
        id,
        art(id === 'clown' ? 'fish' : id) + '<i>' + art('heart') + '</i>',
        'orb memory' + (known ? ' met' : ''),
      )
    })
    this.root.innerHTML =
      '<div class="shore">' +
      button('back', glyph('M6 6L18 18M18 6L6 18'), 'pearl') +
      '</div><div class="memories">' +
      pictures.join('') +
      '</div><output hidden></output>'
    stops.forEach((id) =>
      this.get(id)!.setAttribute('aria-label', names[id] + (saved.has(id) ? ', heart earned' : '')),
    )
  }
  private suggest(id: AnimalID) {
    this.recommended = id
    const lens = this.get('lens')
    if (!lens) return
    lens.classList.toggle('shine', this.progress.finished && !this.gear.tool)
    lens.innerHTML = art('lens') + '<i>' + picture(id) + '</i>'
    lens.setAttribute('aria-label', 'Explore marine life, ' + lessons[id][0] + ' first')
  }
  private choose() {
    // Keep picture locations stable for children navigating by memory.
    const life = this.oceanLife
    const lead = this.likedOnly ? undefined : (this.recommended ?? friends.find((id) => !life.saved.has(id)))
    const pictures = this.entries.map((id) => {
      const met = this.oceanLife.saved.has(id)
      const shell = this.witnessed(id)
      return button(
        'learn-' + id,
        picture(id) +
          (met ? '<i>' + art('badge') + '</i>' : '') +
          (shell ? '<span class="wildShell">' + art('shell0') + '</span>' : '') +
          (life.favorites.has(id) ? '<b>' + art('heart') + '</b>' : ''),
        'orb memory' +
          (met ? ' met' : '') +
          (id === lead
            ? ' shine'
            : !met && !shell && !isNewcomer(id) && !life.favorites.has(id)
              ? ' shadowFriend'
              : ''),
      )
    })
    this.root.innerHTML =
      '<div class="shore">' +
      button('back', glyph('M6 6L18 18M18 6L6 18'), 'pearl') +
      (life.favorites.size ? button('filter', art('heart'), 'pearl like') : '') +
      '</div><div class="specimens">' +
      pictures.join('') +
      '</div><output hidden></output>'
    this.get('filter')?.setAttribute('aria-pressed', String(this.likedOnly))
    for (const id of this.entries)
      this.get('learn-' + id)!.setAttribute(
        'aria-label',
        lessons[id][0] +
          (life.saved.has(id) ? ', discovered' : '') +
          (life.favorites.has(id) ? ', favorite' : '') +
          (this.witnessed(id) ? ', observed in the ocean' : ''),
      )
  }
  private witnessed(id: AnimalID) {
    return behaviors.some((k) => k === id && this.sightings.saved.has(k))
  }
  private dragView() {
    const water = this.get('action')!
    let startX = 0,
      startY = 0,
      moved = false,
      pointer = -1
    water.onpointerdown = (e) => {
      if (!e.isPrimary) return
      water.setPointerCapture(e.pointerId)
      pointer = e.pointerId
      moved = false
      startX = e.clientX
      startY = e.clientY
    }
    water.onpointermove = (e) => {
      if (e.pointerId !== pointer) return
      const dx = e.clientX - startX,
        dy = e.clientY - startY
      if (!moved && Math.hypot(dx, dy) < 7) return
      moved = true
      const size = Math.max(240, Math.min(innerWidth, innerHeight))
      this.oceanLife.turn((dx * 6.2) / size, (dy * 2.7) / size)
      startX = e.clientX
      startY = e.clientY
      water.classList.add('tried')
    }
    water.onlostpointercapture = () => {
      pointer = -1
    }
    water.onclick = (e) => {
      if (moved && e.detail) e.stopPropagation()
    }
  }
  private study(id: AnimalID) {
    this.stop()
    this.mode = 'watch'
    this.recommended = undefined
    this.resumeOffset = 0
    this.oceanLife.begin(id)
    this.render()
    this.say(lessons[id][1], false)
  }
  private closeup() {
    const life = this.oceanLife
    this.root.innerHTML =
      '<div class="shore">' +
      button('back', glyph('M6 6L18 18M18 6L6 18'), 'pearl') +
      button('choices', art('lens'), 'pearl') +
      button('favorite', art('heart'), 'pearl like') +
      iconButton(this.muted ? 'silent' : 'repeat') +
      iconButton('pause') +
      '</div>' +
      button(
        'action',
        '<span>' +
          glyph(
            'M8 13V6a2 2 0 0 1 4 0v6V9a2 2 0 0 1 4 0v4v-2a2 2 0 0 1 4 0v5l-3 5H9l-6-8q0-3 5 0M4 7a6 6 0 1 1 12-4',
          ) +
          '</span>',
        'touchWater',
      ) +
      '<div class="fieldTools">' +
      button(
        'spin',
        glyph('M5 10C0 11 1 17 12 17S24 11 19 10M9 14L12 17L9 20M8 7L12 3L16 7V11L12 14L8 11Z'),
        'pearl',
      ) +
      button(
        'habitat',
        art('map') +
          (behaviors.some((k) => k === life.id)
            ? '<span class="wildShell ' +
              (this.witnessed(life.id) ? 'seen' : '') +
              '">' +
              art('shell0') +
              '</span>'
            : ''),
        'pearl',
      ) +
      '</div>' +
      button('next', glyph('M8 5L16 12L8 19'), 'pearl nextAnimal') +
      button('pip', this.model ? '' : art('pip'), 'miniPip') +
      '<div class="reward" hidden>' +
      art('badge') +
      '</div><output hidden></output>'
    if (behaviors.some((k) => k === life.id))
      this.get('habitat')!.setAttribute(
        'aria-label',
        names.habitat + (this.witnessed(life.id) ? ', shell collected' : ', find a shell'),
      )
    this.dragView()
    this.get('favorite')!.setAttribute('aria-pressed', String(life.favorites.has(life.id)))
    this.get('spin')!.setAttribute('aria-pressed', 'false')
    this.get('next')!.hidden = !life.saved.has(life.id) || this.entries.length < 2
    this.get('action')!.setAttribute('aria-label', lessons[life.id][0] + ', tap to interact')
  }
  observe(camera: T.PerspectiveCamera, dt: number) {
    const life = this.oceanLife
    const wasDone = life.done
    if (!life.interacted && !life.saved.has(life.id) && life.age >= lessons[life.id][2])
      this.get('action')!.classList.remove('tried')
    this.get('action')!.classList.toggle(
      'askTap',
      !life.interacted && !life.saved.has(life.id) && life.age >= lessons[life.id][2],
    )
    const fresh = life.frame(camera, dt, this.muted, this.buddy.reduced)
    if (!wasDone && life.done && behaviors.some((k) => k === life.id) && !this.witnessed(life.id))
      this.get('habitat')!.classList.add('shine')
    if (!life.spinning && this.get('spin')!.getAttribute('aria-pressed') === 'true')
      this.get('spin')!.setAttribute('aria-pressed', 'false')
    if (!fresh) return
    this.get('next')!.hidden = this.entries.length < 2
    this.root.querySelector<HTMLElement>('.reward')!.hidden = false
    if (!this.buddy.reduced) this.burst(50, 27, 12)
    if (!this.muted) {
      note(660, 880, 0.25, 0.13)
      note(880, 1320, 0.45, 0.14, 0.15)
    }
  }
  private discoveries() {
    const b = this.buddy
    return {
      guardians: this.progress.completed,
      reunited: this.progress.has('whale'),
      seen: this.oceanLife.saved,
      favorites: this.oceanLife.favorites,
      hearts: b.reef!.hearts.saved,
      garden: b.guardian!.finished || b.guardian!.replaying,
      charted: !!b.islands!.visited.size,
      deep: !!this.passport.visited.size,
      stories: this.book.finished,
    }
  }
  private storyScreen() {
    const book = this.book
    const back = button('back', glyph('M6 6L18 18M18 6L6 18'), 'pearl')
    const bar =
      '<div class="shore">' +
      back +
      iconButton(this.muted ? 'silent' : 'repeat') +
      iconButton('pause') +
      '</div>'
    this.root.innerHTML =
      bar +
      (this.inStory
        ? '<div class="trail" aria-hidden="true">' +
          [0, 1, 2].map((i) => '<i class="' + (book.step > i ? 'earned' : '') + '"></i>').join('') +
          '</div>' +
          button('storyAction', '<span aria-hidden="true">✦</span>', 'captive seek') +
          '<div class="endTale">' +
          button('again', glyph('M4 10A8 8 0 1 1 5 17M4 4V10H10'), 'pearl') +
          button('another', shellIcon, 'pearl pearlStory') +
          button('storySwim', art('map'), 'pearl') +
          '</div>'
        : '<div class="storyList">' +
          tales
            .map((id) =>
              button(
                'tale-' + id,
                picture(id) + (book.finished.has(id) ? '<i>' + art('badge') + '</i>' : ''),
                'orb chapter ' + (book.recommended === id ? 'shine' : ''),
              ),
            )
            .join('') +
          '</div>') +
      '<output hidden></output>'
    this.get('back')!.setAttribute(
      'aria-label',
      this.inStory
        ? 'Back to ocean adventures'
        : this.storyOrigin === 'room'
          ? 'Back to your underwater home'
          : 'Back to swimming',
    )
    this.get(this.muted ? 'silent' : 'repeat')!.setAttribute(
      'aria-label',
      this.muted ? 'Turn on sound' : 'Hear the story again',
    )
    if (this.inStory) {
      const b = this.get('storyAction')!
      b.hidden = true
      b.onpointerdown = (e) => b.setPointerCapture(e.pointerId)
      b.setAttribute('aria-label', clues[book.id][book.step] ?? 'Story complete')
      this.root.querySelector<HTMLElement>('.endTale')!.hidden = !book.done
    } else
      for (const id of book.finished)
        this.get('tale-' + id)!.setAttribute('aria-label', titles[id] + ', finished')
  }
  storyFrame(cam: T.PerspectiveCamera, dt: number) {
    const book = this.book,
      p = book.frame(cam, dt, this.muted, this.buddy.reduced)
    if (book.done) return
    const b = this.get('storyAction')!
    b.hidden = book.age < 0.48 || !!this.pending
    b.style.left = p.x * 100 + '%'
    b.style.top = p.y * 100 + '%'
    b.classList.toggle('hint', this.muted || this.failed || !this.speaking || book.age > 3.4)
  }
  private readStory() {
    this.say(this.inStory ? this.book.line : 'story0', false)
  }
  private storyPress(id: string) {
    const book = this.book
    if (id === 'stories' && (this.atHome || this.swimming)) {
      this.storyOrigin = this.atHome ? 'room' : 'play'
      this.mode = 'tales'
    } else if (this.resumeBook && (id === 'play' || (this.mode === 'exit' && id === 'pip'))) {
      this.mode = this.resumeBook
      this.resumeBook = undefined
    } else if (this.mode === 'tales' || this.mode === 'tale') {
      if (id === 'pause') {
        this.resumeBook = this.mode
        this.mode = 'pause'
        this.render()
        this.say('paused')
        return true
      }
      if (id === 'back' || id === 'another') {
        this.stop()
        this.mode = this.inStory ? 'tales' : this.storyOrigin
        this.render()
        if (this.mode === 'tales') this.readStory()
        return true
      }
      if (id === 'repeat' || id === 'silent') {
        if (id === 'silent') this.render()
        this.readStory()
        return true
      }
      if (id === 'storySwim' && book.done) {
        this.stop()
        this.mode = 'play'
        this.render()
        this.buddy.fieldTrip(book.id)
        return true
      }
      if (this.mode === 'tales') {
        const key = tales.find((k) => id === 'tale-' + k)
        if (!key) return true
        book.begin(key)
        this.mode = 'tale'
      } else if (id === 'again' && book.done) book.begin(book.id, true)
      else if (id === 'storyAction') {
        const b = this.get(id)!
        if (b.hidden || !book.advance()) return true
        const r = b.getBoundingClientRect()
        this.render()
        if (!this.buddy.reduced)
          this.burst(
            ((r.x + r.width / 2) * 100) / innerWidth,
            ((r.y + r.height / 2) * 100) / innerHeight,
            book.done ? 20 : 7,
          )
        if (!this.muted) note(480, 980, 0.14, 0.1, 0, ((r.x + r.width * 0.5) / innerWidth) * 2 - 1)
        this.respond(book.line)
        return true
      } else return true
    } else return false
    this.render()
    this.readStory()
    return true
  }
  private room() {
    this.house.open(this.discoveries())
    this.roomAspect = 0
    this.root.innerHTML =
      '<div class="shore">' +
      button('back', glyph('M6 6L18 18M18 6L6 18'), 'pearl') +
      button('stories', shellIcon, 'pearl pearlStory') +
      iconButton(this.muted ? 'silent' : 'repeat') +
      iconButton('pause') +
      '</div>' +
      button('window', '<span>' + art('lens') + '</span>', 'porthole') +
      button('visitor', glyph('M8 5L16 12L8 19'), 'pearl invite') +
      furniture.map((id) => button(id, '<span aria-hidden="true">✦</span>', 'captive furnishing')).join('') +
      '<output hidden></output>'
    this.roomLabels()
  }
  private roomLabels() {
    const h = this.house
    this.get('window')!.classList.toggle('cherished', this.oceanLife.favorites.has(h.friend))
    this.get('window')!.setAttribute('aria-label', lessons[h.friend][0] + ', tap for a closer look')
    const next = h.visitors[(h.visitors.indexOf(h.friend) + 1) % h.visitors.length]
    const n = this.get('visitor')!
    n.innerHTML = picture(next) + glyph('M8 5L16 12L8 19')
    n.setAttribute('aria-label', names.visitor + ', ' + lessons[next][0])
    for (const id of furniture) {
      const button = this.get(id)!
      const gift = h.gift(id)
      button.classList.toggle('newGift', !!gift)
      button.setAttribute(
        'aria-label',
        names[id] + ', ' + h.chosen[id] + (gift ? ', new decoration available' : ''),
      )
    }
  }
  roomFrame(camera: T.PerspectiveCamera, dt: number) {
    const a = camera.aspect,
      l = this.house.frame(camera, dt, this.buddy.reduced)
    if (this.roomAspect === a) return
    this.roomAspect = a
    const anchor = (id: string, x: number, y: number, r: number) => {
      const b = this.get(id)!
      b.style.left = 50 + (50 * x) / a + '%'
      b.style.top = 50 - 50 * y + '%'
      if (r) b.style.width = 'max(44px,' + r * 100 + 'vh)'
    }
    anchor('window', 0, l.y, l.radius * 0.97)
    anchor('visitor', l.radius * 0.77, l.y - l.radius * 0.77, 0)
    furniture.forEach((id, i) => anchor(id, (i - 1) * l.gap, l.shelf, l.size))
  }
  private swimControls() {
    const guide = button('follow', art('pip') + '<i aria-hidden="true"></i>', 'orb guide')
    return (
      '<span aria-hidden="true" class="wake"></span><div class="paddle"><i></i></div><div class="climb">' +
      button(
        'lens',
        art('lens'),
        'pearl' + (this.progress.finished && !this.gear.tool && !this.oceanLife.saved.size ? ' shine' : ''),
      ) +
      iconButton('up') +
      iconButton('down') +
      '</div>' +
      guide +
      [0, 1, 2, 3]
        .map((i) => button('trail' + i, '<span aria-hidden="true">✦</span>', 'answer trailHit'))
        .join('') +
      button('journey', art('shell0'), 'pearl journey' + (!this.progress.finished ? ' shine' : '')) +
      (this.gear.tool
        ? button('useTool', gearIcons[this.gear.tool], 'pearl useTool') +
          button('haven', picture(havens[this.gear.tool].id), 'pearl haven').replace(
            '<button ',
            '<button hidden ',
          )
        : '') +
      (this.gear.tool === 'camera' ? '<div hidden class="photoMark" aria-hidden="true"></div>' : '') +
      '<div class="sonarDots"></div><div class="canopy" aria-hidden="true"></div>' +
      button('cottage', cottage, 'pearl cottage') +
      button('stories', shellIcon, 'pearl pearlStory swimStory' + (this.book.finished.size ? '' : ' shine')) +
      button('retryGarden', glyph('M4 10A8 8 0 1 1 5 17M4 4V10H10'), 'pearl replayGarden') +
      tasks
        .map((_, i) => button('care' + i, '<span aria-hidden="true">✦</span>', 'orb captive cleanup'))
        .join('') +
      [0, 1, 2].map((i) => button('fry' + i, '<span aria-hidden="true">✦</span>', 'orb captive')).join('')
    )
  }
  private render() {
    this.focus = -1
    this.portrait = undefined
    this.buddy.stop()
    this.releaseTouch()
    this.root.classList.toggle('gentle', this.buddy.reduced)
    this.root.classList.toggle('simple', this.simple)
    this.sightings.clearFocus()
    this.oceanLife.root.visible = this.watching
    this.house.root.visible = this.atHome
    this.root.dataset.scene = this.mode
    this.book.root.visible = this.inStory
    this.field.root.visible = this.onMission
    this.root.style.setProperty('--suit', colors[this.progress.color])
    this.root.classList.toggle('piloting', this.swimming && this.gear.tool === 'sub')
    this.buddy.cruisingSub = this.gear.tool === 'sub'
    this.buddy.photographing = this.gear.tool === 'camera'
    if (this.onMission) {
      this.missionScreen()
      this.refreshCaption()
      return
    }
    if (this.mode === 'deck' || this.mode === 'photos') {
      this.deck()
      return
    }
    if (this.inStory || this.mode === 'tales') {
      this.storyScreen()
      return
    }
    if (this.atHome) {
      this.room()
      return
    }
    if (this.mode === 'choices') {
      this.choose()
      if (this.returnHome) this.get('back')!.setAttribute('aria-label', 'Back to your underwater home')
      return
    }
    if (this.watching) {
      this.closeup()
      if (this.returnHome) this.get('back')!.setAttribute('aria-label', 'Back to your underwater home')
      return
    }
    if (this.mode === 'map') {
      this.root.dataset.scene = 'map'
      this.chart()
      return
    }
    if (this.mode === 'album') {
      this.album()
      return
    }
    if (this.swimming) this.buddy.enterReef(this.discovery)
    const play = this.mode === 'play'
    this.root.dataset.scene = this.swimming ? 'swim' : play ? 'hello' : this.mode
    const home = this.swimming
      ? (this.simple ? iconButton('show') : '') +
        button('deck', cottage, 'pearl base') +
        button('reef', glyph(icons.home), 'pearl') +
        button('album', art('heart'), 'pearl') +
        button('map', art('map'), 'pearl') +
        button('guard', crest, 'pearl')
      : iconButton('home')
    const sound = iconButton(this.muted ? 'silent' : 'repeat')
    const menu = play
      ? (this.swimming ? sound : '') + iconButton('pause')
      : this.mode === 'pause'
        ? button('gentle', picture('turtle'), 'pearl') + iconButton('simple') + sound + iconButton('captions')
        : ''
    const portrait = (this.model ? '' : art('pip')) + (this.mode === 'ready' ? glyph(icons.play) : '')
    const field = this.swimming
      ? button('pip', '', 'swimmer') + this.swimControls()
      : '<div class="field">' +
        (this.mode === 'pause' ? iconButton('play') : button('pip', portrait, 'puppet hero')) +
        '</div>'
    this.root.innerHTML = `
      <div class="shore">${home}${menu}</div>
      ${field}
      ${play && !this.swimming ? '<div class="buddy">' + sound + '</div>' : ''}
      <output hidden></output>`
    if (this.swimming) {
      this.refreshCaption()
      this.trailButtons = Array.from(this.root.querySelectorAll<HTMLButtonElement>('.trailHit'))
      this.trailButtons.forEach((n) => {
        n.hidden = true
        n.onpointerdown = (e) => n.setPointerCapture(e.pointerId)
      })
      this.giftCheck = 0
      if (this.gear.tool)
        this.get('useTool')!.setAttribute(
          'aria-label',
          { camera: 'Take a photo', sonar: 'Find wildlife', sub: 'Exit submarine' }[this.gear.tool],
        )
      if (!inReef(this.buddy.position)) this.get('reef')!.classList.add('returnNow')
      this.get('album')!.setAttribute('aria-label', this.heartLabel())
      this.get('album')!.classList.toggle('complete', this.buddy.reef!.hearts.saved.size === stops.length)
      this.get('retryGarden')!.hidden = true
      this.care = Array.from(this.root.querySelectorAll<HTMLButtonElement>('.cleanup'))
      this.rings = Array.from(this.root.querySelectorAll<HTMLButtonElement>('.captive:not(.cleanup)'))
      for (const b of [...this.rings, ...this.care]) {
        b.hidden = true
        b.onpointerdown = (e) => b.setPointerCapture(e.pointerId)
      }
      this.controls()
      if (this.recommended) this.suggest(this.recommended)
      return
    }
    this.get('gentle')?.setAttribute('aria-pressed', String(this.buddy.reduced))
    this.get('simple')?.setAttribute('aria-pressed', String(this.simple))
    const cap = this.get('captions')
    cap?.setAttribute('aria-pressed', String(this.caption))
    const volume = this.root.querySelector<HTMLButtonElement>('.shore [data-pip="repeat"]')
    if (volume) {
      volume.dataset.pip = 'mute'
      volume.setAttribute('aria-label', 'Mute')
    }
    this.get(this.mode === 'pause' ? 'play' : 'pip')?.classList.add('shine')
  }
  private get(id: string) {
    return this.root.querySelector<HTMLButtonElement>(`[data-pip="${id}"]`)
  }
  private burst(x: number, y: number, count: number) {
    if (this.buddy.reduced) return
    for (let i = 0; i < count; i++) {
      const b = document.createElement('i')
      b.className = 'spark'
      b.style.cssText = `left:${x}%;top:${y}%;--fly:${(Math.random() - 0.5) * 55}vmin;animation-delay:${Math.random() * 0.21}s`
      this.root.append(b)
      b.onanimationend = () => b.remove()
    }
  }
  private press(id: string) {
    if (!this.active) return
    if (id === 'silent' || (!this.muted && id !== 'mute')) startAudio(0.27)
    if ((this.mode === 'pause' && (id === 'gentle' || id === 'simple')) || (this.swimming && id === 'show')) {
      if (id === 'gentle') this.buddy.reduced = !this.buddy.reduced
      else this.simple = id === 'simple' && !this.simple
      this.savePreferences()
      if (id === 'show') this.render()
      else {
        this.root.classList.toggle('gentle', this.buddy.reduced)
        this.get(id)?.setAttribute('aria-pressed', String(id === 'gentle' ? this.buddy.reduced : this.simple))
      }
      return
    }
    if (id === 'silent') {
      this.muted = false
      this.savePreferences()
    }
    if (this.adventurePress(id)) return
    if (this.storyPress(id)) return
    if (
      (this.swimming && id === 'cottage') ||
      (this.resumeHome && (id === 'play' || (this.mode === 'exit' && id === 'pip')))
    ) {
      this.stop()
      this.resumeHome = false
      this.mode = 'room'
      this.render()
      this.say('questHome', false)
      return
    }
    if (this.atHome) {
      const h = this.house
      if (id === 'back') {
        this.stop()
        this.mode = 'play'
        this.render()
      } else if (id === 'pause') {
        this.resumeHome = true
        this.mode = 'pause'
        this.render()
        this.say('paused')
      } else if (id === 'window') {
        this.returnHome = true
        this.likedOnly = false
        this.study(h.friend)
      } else if (id === 'repeat' || id === 'silent') {
        if (id === 'silent') this.render()
        this.say('questHome', false)
      } else if (id === 'visitor' || furniture.some((k) => id === k)) {
        if (id === 'visitor') h.next()
        else h.swap(furniture.find((k) => id === k)!)
        this.roomLabels()
        if (!this.buddy.reduced) {
          const r = this.get(id)!.getBoundingClientRect()
          this.burst(
            ((r.left + r.width / 2) * 100) / innerWidth,
            ((r.top + r.height / 2) * 100) / innerHeight,
            8,
          )
        }
      }
      return
    }
    if (this.swimming && id === 'guard') {
      const b = this.buddy
      if (b.headingToGarden) b.cancelRoute()
      else if (b.guardian!.active) this.say(b.guardian!.finished ? 'friends' : this.gardenCue(), false)
      else {
        this.stop()
        b.visitGarden()
      }
      return
    }
    if (this.swimming && /^care[0-8]$/.test(id)) {
      this.helpGarden(Number(id.slice(4)))
      return
    }
    if (this.swimming && id === 'retryGarden') {
      if (this.buddy.guardian!.replay(this.buddy.time)) this.say('questGarden', false)
      return
    }
    if (
      this.swimming &&
      this.buddy.guardian?.active &&
      (id === 'pip' || (id === 'follow' && !this.buddy.guardian.finished))
    ) {
      this.buddy.pip.react('wink')
      this.respond(this.buddy.guardian.finished ? 'learnCoral' : this.gardenCue())
      return
    }
    if ((this.swimming && id === 'lens') || (this.watching && id === 'choices')) {
      this.invited = true
      if (this.swimming) this.likedOnly = false
      this.buddy.cancelRoute(false)
      this.stop()
      this.mode = 'choices'
      this.render()
      return
    }
    if (this.mode === 'choices' || this.watching) {
      const key = id.slice(6)
      if (this.mode === 'choices' && id === 'filter' && this.oceanLife.favorites.size) {
        this.likedOnly = !this.likedOnly
        this.render()
        return
      }
      if (id.startsWith('learn-') && isFriend(key)) this.study(key)
      else if (id === 'back') {
        this.stop()
        this.recommended = undefined
        this.mode = this.returnHome ? 'room' : 'play'
        this.returnHome = false
        this.render()
      } else if (this.watching) {
        const life = this.oceanLife
        if (id === 'favorite') {
          const liked = life.favorite()
          if (!liked) this.likedOnly = false
          this.get('favorite')!.setAttribute('aria-pressed', String(liked))
          this.get('next')!.hidden = !life.saved.has(life.id) || this.entries.length < 2
          if (liked && !this.buddy.reduced) {
            const r = this.get('favorite')!.getBoundingClientRect()
            this.burst(
              ((r.x + r.width / 2) * 100) / innerWidth,
              ((r.y + r.height / 2) * 100) / innerHeight,
              6,
            )
          }
          if (!this.muted) note(liked ? 540 : 860, liked ? 1080 : 470, 0.27, 0.16)
        } else if (id === 'habitat') {
          this.returnHome = false
          this.stop()
          this.page = 0
          this.mode = 'play'
          this.render()
          this.buddy.fieldTrip(life.id)
        } else if (id === 'spin') {
          life.spin(this.buddy.reduced)
          this.get('spin')!.setAttribute('aria-pressed', String(life.spinning))
          this.get('action')!.classList.add('tried')
        } else if (id === 'pause') {
          this.bookmark()
          this.mode = 'pause'
          this.render()
          this.say('paused')
        } else if (id === 'action') {
          if (life.tap()) {
            this.get('action')!.classList.add('tried')
            if (!this.muted && life.id !== 'dolphin') note(390, 690, 0.26, 0.1)
          }
        } else if (id === 'next' && life.saved.has(life.id)) {
          this.study(
            this.entries.find((k) => !life.saved.has(k)) ??
              this.entries[(this.entries.indexOf(life.id) + 1) % this.entries.length],
          )
        } else if (
          id === 'pip' &&
          !this.muted &&
          life.saved.has(life.id) &&
          (life.id === 'turtle' || life.id === 'clown' || life.id === 'jelly')
        ) {
          this.say(({ turtle: 'turtleFact', clown: 'fishFact', jelly: 'jellyFact' } as const)[life.id], false)
        } else if (['silent', 'repeat', 'pip'].includes(id)) {
          this.study(life.id)
        }
      }
      return
    }
    if (this.resumeStudy && (id === 'play' || (this.mode === 'exit' && id === 'pip'))) {
      this.resumeStudy = false
      this.stop()
      this.mode = 'watch'
      this.render()
      if (Number.isFinite(this.resumeOffset))
        this.say(lessons[this.oceanLife.id][1], false, this.resumeOffset)
      return
    }
    if (this.mode === 'map') {
      const page = tabIcons.findIndex((_, i) => 'page' + i === id)
      if (page >= 0) {
        this.page = page
        this.render()
        if (!this.muted) note(420 + page * 75, 700 + page * 85, 0.23, 0.14)
        return
      }
      const destination = ports.find((p) => p.key === id)
      if (destination) {
        this.finishRoute()
        this.stop()
        this.recommended = undefined
        this.mode = 'play'
        this.gear.goal = undefined
        this.buddy.travelTo(destination)
        this.render()
        this.lastSwimLine = 'letsSwim'
        if (!this.muted) note(420, 940, 0.48, 0.12)
        return
      }
    }
    if (this.mode === 'map' || this.mode === 'album') {
      this.stop()
      this.mode = 'play'
      this.render()
      if (isPlace(id)) {
        this.finishRoute()
        this.gear.goal = undefined
        this.buddy.sail(id)
      }
      if (id === 'back') this.remindSwimmer()
      if (id === 'back' && this.buddy.school?.ready(this.buddy.time)) this.say('popReplay', false)
      if (isPlace(id) || collectible(id)) this.page = 0
      if (collectible(id)) this.buddy.guideSwim(this.buddy.reef!.target(id))
      return
    }
    if (this.swimming && this.buddy.school?.ready(this.buddy.time) && id === 'repeat') {
      this.respond('popReplay')
      return
    }
    if (this.swimming && /^fry[0-2]$/.test(id)) {
      this.free(Number(id[3]))
      return
    }
    if (this.swimming && id === 'pip' && this.buddy.time < this.buddy.peekUntil) {
      this.buddy.peekUntil = 0
      this.buddy.pip.react('twirl')
      this.progress.games++
      this.progress.save()
      const rect = this.get('pip')!.getBoundingClientRect()
      this.burst(
        ((rect.x + rect.width / 2) * 100) / innerWidth,
        ((rect.y + rect.height / 2) * 100) / innerHeight,
        14,
      )
      if (!this.muted) note(520, 1040, 0.32, 0.21)
      return
    }
    if (this.swimming && id === 'pip' && this.buddy.school?.ready(this.buddy.time)) {
      this.respond('popHint')
      this.buddy.pip.react('wink')
      return
    }
    if (this.swimming && id === 'map') {
      this.mode = 'map'
      this.render()
      this.say('questMap', false)
      return
    }
    if (this.swimming && id === 'album') {
      this.buddy.cancelRoute(false)
      this.mode = 'album'
      this.render()
      this.say('friends', false)
      return
    }
    if (this.swimming && id === 'reef') {
      this.gear.goal = undefined
      this.stop()
      this.page = 0
      this.recommended = undefined
      const found = this.buddy.found
      this.buddy.reset()
      this.buddy.found = found
      this.render()
      this.buddy.pip.react('twirl')
      this.say('letsSwim', false)
      return
    }
    if (this.swimming && id === 'pip' && this.current?.close && !this.buddy.following) {
      const local = this.current.close
      if (!this.progress.has(local)) this.startChapter(local, true)
      else if (this.progress.finished) this.parade()
      else this.press('follow')
      return
    }
    if (this.swimming && id === 'follow' && !inReef(this.buddy.position)) {
      this.get('reef')!.classList.add('returnNow')
      this.respond('questReturn')
      return
    }
    if (this.swimming && id === 'follow') {
      if (this.buddy.following) this.buddy.cancelRoute()
      else if (this.current?.close && !this.progress.has(this.current.close))
        this.startChapter(this.current.close, true)
      else {
        this.page = 0
        const next =
          this.current?.close || this.buddy.found || this.progress.completed
            ? this.current?.onward(this.progress, this.buddy.yaw)
            : undefined
        if (next) this.buddy.swimToPearl(next.point)
        else this.buddy.guideSwim()
      }
      return
    }
    if (
      this.swimming &&
      id === 'pip' &&
      !this.buddy.following &&
      this.buddy.time >= this.nextNudge - 4 &&
      !this.progress.finished
    ) {
      this.buddy.pip.react('wink')
      this.showQuestHint()
      this.nextNudge = this.buddy.time + 50
      return
    }
    if (this.swimming && id === 'pip') {
      if (this.buddy.school?.saved.size && !this.buddy.following) {
        this.buddy.school.trick(this.buddy.time)
        this.song([...this.buddy.school.saved][0], true)
      } else if (this.buddy.offering && !this.buddy.found) {
        this.page = 0
        this.buddy.guideSwim()
        return
      }
      this.buddy.cancelRoute()
      const rect = this.get('pip')!.getBoundingClientRect()
      if (!this.buddy.reduced && this.buddy.call()) {
        const heart = document.createElement('span')
        heart.className = 'affection'
        heart.textContent = '♥'
        heart.setAttribute('aria-hidden', 'true')
        heart.style.left = rect.x + rect.width * 0.81 + 'px'
        heart.style.top = rect.y + rect.height * 0.19 + 'px'
        this.root.append(heart)
        heart.onanimationend = () => heart.remove()
      } else if (this.buddy.reduced) this.buddy.call()
      return
    }
    if (this.swimming && id === 'repeat') {
      if (this.lastSwimLine) this.say(this.lastSwimLine, false)
      else this.buddy.call()
      return
    }
    if (this.mode === 'play' && !this.ocean && id === 'pip') {
      clearTimeout(this.timer)
      this.hintAt = 0
      this.ocean = true
      this.progress.visit()
      this.invited = false
      this.buddy.pip.react(this.progress.games ? 'wink' : this.progress.visits > 1 ? 'twirl' : 'delight')
      this.render()
      if (this.progress.finale) {
        this.parade()
        return
      }
      if (!this.muted) note(460, 780, 0.36, 0.25)
      if (this.progress.finished || this.simple) this.respond('friends')
      else this.showQuestHint()
      return
    }
    if (id === 'home' && this.mode === 'exit') {
      this.stop()
      this.active = false
      this.root.hidden = true
      this.root.replaceChildren()
      this.leave()
      return
    }
    if (id === 'captions') {
      this.caption = !this.caption
      this.savePreferences()
      this.get(id)!.setAttribute('aria-pressed', String(this.caption))
      this.root.querySelector('output')!.hidden = !(this.failed || this.muted || this.caption)
      return
    }
    if (id === 'mute' || id === 'silent') {
      this.muted = id === 'mute'
      this.savePreferences()
      if (this.muted) releaseAudio()
      this.render()
      this.say(this.swimming ? (this.lastSwimLine ?? 'friends') : this.prompt)
      return
    }
    if (id === 'repeat' && this.mode !== 'play' && this.mode !== 'ready') {
      this.say(this.prompt)
      return
    }
    if (id === 'home' || id === 'pause' || id === 'play' || this.mode !== 'play') {
      this.mode = id === 'home' ? 'exit' : id === 'pause' ? 'pause' : 'play'
      this.render()
      if (this.swimming) {
        this.stop()
        this.buddy.call(false)
        this.remindSwimmer()
      } else this.say(this.prompt)
      return
    }
    if (id === 'repeat') this.respond('hello')
  }
  key(code: string) {
    if (this.onMission || this.mode === 'deck' || this.mode === 'photos') {
      if (code === 'Escape' || code === 'KeyH') {
        this.press('back')
        return
      }
      if (code === 'KeyP') {
        this.press(this.onMission ? 'pause' : 'back')
        return
      }
      if (code === 'KeyR') {
        this.press(this.muted ? 'silent' : 'repeat')
        return
      }
    }
    if (this.swimming && this.trail?.active && code === 'Enter') {
      if (this.trail.ready) this.press('trail' + this.trail.answer)
      else this.press('pip')
      return
    }
    if (this.swimming && ['KeyQ', 'KeyL', 'KeyX'].includes(code)) {
      this.press(code === 'KeyQ' ? 'journey' : code === 'KeyL' ? 'deck' : 'useTool')
      return
    }
    if ((this.swimming || this.atHome) && code === 'KeyJ') {
      this.press('stories')
      return
    }
    if (this.mode === 'tales' || this.inStory) {
      if (['KeyJ', 'Escape', 'KeyH'].includes(code)) {
        this.press('back')
        return
      }
      if (code === 'KeyP') {
        this.press('pause')
        return
      }
      if (code === 'KeyR') {
        this.press(this.muted ? 'silent' : 'repeat')
        return
      }
      if (this.mode === 'tales' && this.focus < 0 && (code === 'Enter' || code === 'Space')) {
        this.press('tale-' + this.book.recommended)
        return
      }
    }
    if (this.swimming && this.simple && code === 'KeyV') {
      this.press('show')
      return
    }
    if (this.swimming && code === 'KeyN') {
      this.press('cottage')
      return
    }
    if (this.atHome) {
      if (['Escape', 'KeyN', 'KeyH'].includes(code)) {
        this.press('back')
        return
      }
      if (code === 'KeyP') {
        this.press('pause')
        return
      }
      if (code === 'KeyR') {
        this.press(this.muted ? 'silent' : 'repeat')
        return
      }
      if (code === 'KeyE') {
        this.press('window')
        return
      }
    }
    if (this.mode === 'map' && (code === 'PageDown' || code === 'PageUp')) {
      this.press('page' + ((this.page + (code === 'PageDown' ? 1 : 3)) % 4))
      return
    }
    if (this.swimming && code === 'KeyE') {
      this.press('lens')
      return
    }
    if (this.watching || this.mode === 'choices') {
      if (code === 'KeyF') {
        this.press(this.watching ? 'favorite' : 'filter')
        return
      }
      if (this.watching && ['KeyM', 'KeyT', 'KeyA', 'KeyD', 'KeyW', 'KeyS'].includes(code)) {
        if (code === 'KeyM') this.press('habitat')
        else if (code === 'KeyT') this.press('spin')
        else
          this.oceanLife.turn(
            code === 'KeyA' ? -0.48 : code === 'KeyD' ? 0.48 : 0,
            code === 'KeyW' ? -0.24 : code === 'KeyS' ? 0.24 : 0,
          )
        return
      }
      if (code === 'KeyE' && this.watching) {
        this.press('choices')
        return
      }
      if (['Escape', 'KeyE', 'KeyH'].includes(code) || (!this.watching && code === 'KeyP')) {
        this.press('back')
        return
      }
      if (code === 'KeyP') {
        this.press('pause')
        return
      }
      if (code === 'KeyR') {
        if (this.watching) this.press('repeat')
        return
      }
    }
    if (
      (this.mode === 'map' || this.mode === 'album') &&
      ['KeyM', 'Escape', 'KeyP', 'KeyH', 'KeyF', 'KeyR'].includes(code)
    ) {
      this.press('back')
      return
    }
    if (this.swimming && code === 'KeyM') {
      this.press('map')
      return
    }
    if (this.swimming && code === 'KeyF') {
      this.press('album')
      return
    }
    if (this.swimming) {
      if (code === 'KeyB') {
        this.press('guard')
        return
      }
      if (code === 'Enter' && this.buddy.guardian?.active) {
        const i = this.care.findIndex((n) => !n.hidden)
        if (i >= 0) this.press('care' + i)
        else if (!this.get('retryGarden')!.hidden) this.press('retryGarden')
        return
      }
      if (code === 'Enter' && this.buddy.school?.ready(this.buddy.time)) {
        this.press('fry' + this.rings.findIndex((b) => !b.hidden))
        return
      }
      if (code === 'KeyG' || code === 'KeyH') {
        this.press(code === 'KeyG' ? 'follow' : 'reef')
        return
      }
      if (/^(Key[WASDC]|Arrow.*|Space|Control.*|Shift.*)$/.test(code)) {
        this.buddy.keys.add(code)
        return
      }
    }
    if (code === 'Escape' || code === 'KeyP') {
      this.press(this.mode === 'play' ? 'pause' : 'play')
      return
    }
    if (code === 'KeyR') {
      this.press('repeat')
      return
    }
    if (code === 'KeyH') {
      this.press('home')
      return
    }
    if (code === 'Space' || code === 'Enter') {
      if (this.mode === 'choices' && this.focus < 0) {
        const target = this.likedOnly
          ? this.entries[0]
          : (this.recommended ?? friends.find((k) => !this.oceanLife.saved.has(k)) ?? friends[0])
        this.press('learn-' + target)
        return
      }
      this.press(this.options[this.focus] || this.options[0])
      return
    }
    if (!code.startsWith('Arrow')) return
    this.get(this.options[this.focus])?.classList.remove('picked')
    this.focus =
      this.focus < 0
        ? code === 'ArrowLeft'
          ? this.options.length - 1
          : 0
        : (this.focus + this.options.length + (code === 'ArrowLeft' || code === 'ArrowUp' ? -1 : 1)) %
          this.options.length
    this.get(this.options[this.focus])?.classList.add('picked')
  }
  private showQuestHint() {
    this.advertised = true
    this.invited = true
    this.respond(
      this.progress.finished
        ? 'learnInvite'
        : this.progress.completed || this.progress.visits > 1
          ? 'questAgain'
          : 'questIntro',
    )
  }
  update(dt: number, t: number) {
    const live =
      this.onMission ||
      this.mode === 'deck' ||
      this.mode === 'play' ||
      this.watching ||
      this.atHome ||
      this.inStory ||
      this.mode === 'tales'
    if (
      this.swimming &&
      !this.buddy.guardian?.active &&
      !this.simple &&
      !this.invited &&
      this.buddy.time > 3.7 &&
      !this.speaking &&
      !this.buddy.following &&
      !this.buddy.school?.ready(this.buddy.time)
    ) {
      this.showQuestHint()
    }
    const mouth = (this.mouth = this.voice.mouth())
    const opening = mouth > 0.05 ? mouth.toFixed(2) : ''
    if (this.root.style.getPropertyValue('--talk') !== opening) this.root.style.setProperty('--talk', opening)
    if (this.hintAt && performance.now() > this.hintAt) {
      this.say('helloHint', false)
    }
    ambient(
      t,
      this.swimming ? this.buddy.velocity.length() : 0,
      live && !this.muted ? (this.speaking ? 0.16 : 0.27) : 0,
      this.swimming && this.buddy.cruisingSub,
      this.swimming ? -this.buddy.position.y : 0,
    )
    try {
      const pad = navigator.getGamepads?.().find((p) => p?.connected)
      if (this.swimming && pad) {
        this.buddy.pad.set(
          Math.abs(pad.axes[0]) > 0.15 ? pad.axes[0] : 0,
          Math.abs(pad.axes[1]) > 0.15 ? pad.axes[1] : 0,
        )
        if (Math.abs(pad.axes[2]) > 0.15 || Math.abs(pad.axes[3]) > 0.15) this.buddy.cancelRoute(false)
        const ease = this.buddy.reduced ? 0.64 : 1
        if (Math.abs(pad.axes[2]) > 0.15) this.buddy.yaw -= dt * pad.axes[2] * 1.75 * ease
        if (Math.abs(pad.axes[3]) > 0.15) this.buddy.pitch -= dt * pad.axes[3] * 1.1 * ease
      } else this.buddy.pad.set(0, 0)
      if (this.watching && pad) {
        const x = pad.axes[2] || 0,
          y = pad.axes[3] || 0
        if (Math.hypot(x, y) > 0.2) this.oceanLife.turn(x * dt * 3, y * dt * 1.6)
      }
      const key =
        pad &&
        (this.swimming && pad.buttons[15]?.pressed
          ? 'KeyQ'
          : this.swimming && pad.buttons[14]?.pressed
            ? 'KeyL'
            : this.swimming && pad.buttons[10]?.pressed
              ? 'KeyX'
              : (this.swimming || this.atHome || this.inStory || this.mode === 'tales') &&
                  pad.buttons[8]?.pressed
                ? 'KeyJ'
                : (this.swimming || this.atHome) && pad.buttons[13]?.pressed
                  ? 'KeyN'
                  : (this.swimming || this.watching || this.mode === 'choices') && pad.buttons[2]?.pressed
                    ? 'KeyE'
                    : pad.buttons[0]?.pressed
                      ? this.swimming
                        ? 'Enter'
                        : 'Space'
                      : this.swimming && pad.buttons[12]?.pressed
                        ? 'KeyB'
                        : this.swimming && pad.buttons[5]?.pressed
                          ? 'KeyM'
                          : this.swimming && pad.buttons[4]?.pressed
                            ? 'KeyF'
                            : this.swimming && pad.buttons[3]?.pressed
                              ? 'KeyG'
                              : pad.buttons[1]?.pressed
                                ? 'KeyR'
                                : pad.buttons[9]?.pressed
                                  ? 'KeyP'
                                  : !this.swimming && (pad.buttons[14]?.pressed || pad.axes[0] < -0.55)
                                    ? 'ArrowLeft'
                                    : !this.swimming && (pad.buttons[15]?.pressed || pad.axes[0] > 0.55)
                                      ? 'ArrowRight'
                                      : '')
      if (key && !this.padDown) this.key(key)
      this.padDown = !!key
    } catch {}
  }
}
