const { sin, cos, PI, atan2 } = Math
const omega = PI / 30
export const length = 2304
export const districtSpan = length / 6
const cruise = length / 60
const corners = [
  [2, 144],
  [161, 299],
  [649, 802],
  [818, 921],
  [946, 1116],
  [1127, 1267],
  [1279, 1397],
  [1404, 1555],
  [1612, 1711],
  [1738, 1879],
  [1926, 2044],
  [2114, 2284],
]
const halfSweep = 0.18
const laneOffset = 1.16
function segment(s, mode) {
  const d = ((s % length) + length) % length
  let outside = 1
  for (const [start, end] of corners) {
    if (d < start) break
    if (d < end) {
      const span = end - start
      const u = (d - start) / span
      if (mode === 'curve') return (-outside * 60 * halfSweep * (u * (1 - u)) ** 2) / span
      if (mode === 'bearing') return outside * halfSweep * (1 - 2 * u ** 3 * (10 + u * (-15 + 6 * u)))
      return outside * laneOffset * (1 - 2 * u ** 4 * (35 + u * (-84 + u * (70 - 20 * u))))
    }
    outside *= -1
  }
  return mode === 'curve' ? 0 : outside * (mode === 'bearing' ? halfSweep : laneOffset)
}
export const curvature = (s) => segment(s, 'curve')
export const bearing = (s) => segment(s, 'bearing')
export const path = (t) => segment(distance(t), 'lane')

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
