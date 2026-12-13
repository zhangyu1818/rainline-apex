import { fwidth, mix, smoothstep } from 'three/tsl'

export function cut(signal, threshold, minWidth = 0.002, maxWidth = 0.095) {
  const d = signal.sub(threshold)
  const width = fwidth(d).mul(0.64).clamp(minWidth, maxWidth)
  return smoothstep(width.negate(), width, d)
}

export function steps(light, dark, middle, lit, first = 0.05, second = 0.5) {
  return mix(mix(dark, middle, cut(light, first)), lit, cut(light, second))
}
