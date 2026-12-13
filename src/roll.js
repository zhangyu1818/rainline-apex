import { bank, lateral, speed, thrust } from './route.js'

export function rollMotion() {
  const rate = 240,
    total = rate * 60,
    stride = 7
  const data = new Float32Array(total * stride)
  function damper(frequency, damping) {
    let value = 0,
      velocity = 0
    return (target) => {
      velocity += (frequency * frequency * (target - value) - 2 * damping * frequency * velocity) / rate
      value += velocity / rate
      return value
    }
  }
  const follow = damper(10.4, 0.89),
    pelvis = damper(8.3, 0.89),
    shoulders = damper(9, 0.74),
    head = damper(11, 0.78),
    brace = damper(8.8, 0.87)
  let last = 0
  for (let i = -rate * 3; i < total; i++) {
    const t = i / rate
    const lean = follow(bank(t + 0.15))
    const angularVelocity = (lean - last) * rate
    last = lean
    const transfer = pelvis(lean * 1.45)
    const spine = shoulders(lean * 1.21)
    const neck = head(spine)
    const offset = 0.082 * spine + 0.051 * (spine - lean * 1.21)
    const tuck = brace((0.41 * (speed(t) - 38.4)) / 9.6 + (0.47 * thrust(t)) / 5.6 + Math.abs(spine) * 0.64)
    const steer = Math.atan2(1.534 * lateral(t), speed(t) ** 2) - 0.007 * angularVelocity
    if (i >= 0) data.set([lean, transfer, offset, neck, tuck, steer, angularVelocity], i * stride)
  }
  const frame = new Float64Array(stride)
  return (t) => {
    const x = t * rate,
      j = Math.floor(x),
      k = (((j % total) + total) % total) * stride
    const n = (k + stride) % data.length
    const a = x - j
    for (let i = 0; i < stride; i++) frame[i] = data[k + i] * (1 - a) + data[n + i] * a
    return frame
  }
}
