// Small inputs are common when a thumb rests on the glass.
export function paddlePower(distance: number) {
  const x = Math.min(1, Math.max(0, (distance - 0.12) / 0.88))
  return x * (0.62 + 0.38 * x)
}
export function turn(delta: number, reach: number) {
  return Math.sign(delta) * paddlePower(Math.abs(delta) / Math.max(48, reach))
}
export const comfortKey = 'abyssal.pip.comfort.v1'
export function preferences(reduce: boolean) {
  let data
  try {
    data = JSON.parse(localStorage.getItem(comfortKey) ?? 'null')
  } catch {}
  return {
    gentle: typeof data?.gentle === 'boolean' ? data.gentle : reduce,
    caption: data?.caption === true,
    simple: data?.simple === true,
    muted: data?.muted === true,
  }
}
export function pixelRatio(width: number, height: number, dpr: number, quality: number, scale: number) {
  const phone = Math.min(width, height) < 600
  const maxRatio = [0.78, phone ? 1.52 : 1.12, phone ? 2 : 1.7][quality]
  const ceiling = Math.min(dpr, maxRatio, Math.sqrt([660000, 1900000, 3400000][quality] / (width * height)))
  return Math.min(ceiling, Math.max(phone ? 0.72 : 0.34, ceiling * scale))
}
// Count sustained stalls, ignoring a single long frame after a jump or tab change.
// A slower recovery prevents rapid oscillation around the threshold.
export class FrameBudget {
  scale = 1
  private slow = 0
  private fast = 0
  sample(dt: number) {
    if (dt <= 0 || !Number.isFinite(dt)) return false
    this.slow = dt > 0.041 ? this.slow + 1 : Math.max(0, this.slow - 2)
    this.fast = dt < 0.027 ? this.fast + 1 : 0
    if (this.slow >= 9 && this.scale > 0.42) {
      this.scale = Math.max(0.42, this.scale * (dt > 0.1 ? 0.68 : 0.87))
      this.slow = 0
      return true
    }
    if (this.fast >= 150 && this.scale < 1) {
      this.scale = Math.min(1, this.scale + 0.07)
      this.fast = 0
      return true
    }
    return false
  }
}
