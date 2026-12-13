const { sin, cos, PI, atan2, min, max } = Math
const omega = PI / 30
export const length = 2304
export const districtSpan = length / 6
const cruise = length / 60
const maneuvers = [
  [0.57, 2.48, -1.25],
  [5.21, 2.46, 1.24],
  [9.08, 2.19, -1.32],
  [13.36, 2.26, 1.27],
  [18.02, 2.42, -1.42],
  [22.63, 2.29, 1.19],
  [27.4, 2.43, -1.32],
  [32.19, 2.29, 1.37],
  [36.29, 2.62, -1.26],
  [41.19, 2.53, 1.29],
  [45.77, 2.37, -1.31],
  [50.77, 2.35, 1.42],
  [54.11, 2.14, -1.09],
  [57.06, 2.55, 1.21],
]
export function path(time) {
  const t = ((time % 60) + 60) % 60
  let lane = 1.21
  for (const [start, duration, next] of maneuvers) {
    if (t <= start) break
    const k = (t - start) / duration
    if (k < 1) {
      lane += (next - lane) * k ** 4 * (35 + k * (-84 + k * (70 - 20 * k)))
      break
    }
    lane = next
  }
  return lane + 0.157 * sin(t * omega * 7) + 0.103 * sin(t * omega * 11 - 0.94)
}
export function distance(t) {
  const x = t * omega
  return cruise * t + 7.85 * (sin(6 * x + 0.8) - sin(0.8)) + 10.45 * sin(2 * x) + 2.36 * sin(9 * x)
}
export function speed(t) {
  const x = t * omega
  return cruise + omega * (47.1 * cos(6 * x + 0.8) + 20.9 * cos(2 * x) + 21.24 * cos(9 * x))
}
export function thrust(t) {
  const x = t * omega
  return -(omega ** 2) * (282.6 * sin(6 * x + 0.8) + 41.8 * sin(2 * x) + 191.16 * sin(9 * x))
}
export function curvature(s) {
  const d = ((s % length) + length) % length
  const rail = min(1, max(0, (Math.abs(d - 477) - 166) / 58))
  const fade = rail * rail * (3 - 2 * rail)
  const a = ((d - 8) * 2 * PI) / districtSpan
  return -0.805 * fade * (0.00412 * sin(a) + 0.00057 * sin(3 * a) + 0.00046 * sin(a * 1.5))
}
export function heading(t) {
  const v = speed(t)
  const slope = (path(t + 0.018) - path(t - 0.018)) / 0.036
  return -atan2(slope, v * (1 - path(t) * curvature(distance(t))))
}
export function lateral(t) {
  const h = 0.028
  const yawRate = curvature(distance(t)) * speed(t) - (heading(t + h) - heading(t - h)) / (2 * h)
  return (yawRate * speed(t) * (1 - curvature(distance(t)) * path(t))) / cos(heading(t))
}
export function bank(t) {
  return atan2(lateral(t), 9.81)
}
