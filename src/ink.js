import * as T from 'three/webgpu'
import {
  Fn,
  color,
  float,
  mix,
  mrt,
  normalViewGeometry,
  output,
  screenUV,
  smoothstep,
  texture,
  uniform,
  vec2,
  vec4,
  viewportSize,
} from 'three/tsl'

export function drawLines(world, frame) {
  const pen = Fn((builder) => {
    const weight = builder.material.pen
    if (weight === undefined) return vec4(0)
    return vec4(normalViewGeometry.xy.mul(0.5).add(0.5), Math.abs(weight), weight > 0 ? 1 : 0.34)
  })()
  const buffer = world.getTexture('pen')
  buffer.type = T.UnsignedByteType
  const targets = mrt({ output, pen }).setClearColor('pen', 0, 0)
  targets.setBlendMode('pen', new T.BlendMode(T.MaterialBlending))
  world.setMRT(targets)
  const profile = texture(buffer)
  const p = profile.sample(screenUV)
  const depth = world.getTextureNode('depth')
  const pixel = vec2(1).div(viewportSize)
  const radius = pixel.mul(viewportSize.y.div(785).clamp(1, 2.4))
  const rider = smoothstep(0.38, 0.97, p.a)
  const wall = smoothstep(0.06, 0.335, p.a).mul(rider.oneMinus())
  let contour = float(0),
    crease = float(0),
    border = float(0)
  for (const axis of [vec2(1, 0), vec2(0, 1)]) {
    const offset = radius.mul(axis)
    const a = screenUV.sub(offset),
      b = screenUV.add(offset)
    const l = profile.sample(a),
      r = profile.sample(b)
    const dl = depth.sample(a).r.sub(depth.r).mul(73.9)
    const dr = depth.sample(b).r.sub(depth.r).mul(73.9)
    const breakDepth = dl.add(dr).abs().min(dl.abs().max(dr.abs()))
    const fold = smoothstep(0.033, 0.11, breakDepth)
    const turn = l.xy.add(r.xy).sub(p.xy.mul(2)).length()
    const seam = smoothstep(0.245, 0.55, turn)
    const shape = l.a.max(r.a).min(p.a)
    const local = seam
      .mul(0.8)
      .max(fold)
      .mul(p.b)
      .mul(smoothstep(0.09, 0.32, shape))
    crease = crease.max(local)
    const adjacent = l.a.max(r.a)
    const nib = smoothstep(0.07, 0.57, l.b.max(r.b))
    border = border.max(adjacent.sub(p.a).mul(2.55).mul(nib))
    const outer = adjacent.sub(p.a).mul(smoothstep(0.35, 0.88, adjacent))
    contour = contour.max(outer.mul(nib.mul(0.76).add(0.24)))
  }
  const displacement = uniform(new T.Vector2())
  const spread = displacement.mul(screenUV.sub(0.5).length().mul(0.96).add(0.57))
  let blur = frame.rgb.mul(1.35)
  let total = float(1.35)
  for (let i = -5; i <= 5; i++) {
    if (i === 0) continue
    const at = screenUV.add(spread.mul(i / 10))
    const weight = smoothstep(0.36, 0.62, profile.sample(at).a)
      .oneMinus()
      .mul(1 - 0.068 * Math.abs(i))
    blur = blur.add(frame.sample(at).rgb.mul(weight))
    total = total.add(weight)
  }
  const keep = wall.mul(0.068).add(0.493).max(rider)
  const paint = mix(blur.div(total), frame.rgb, keep)
  const hair = smoothstep(0.1, 0.38, p.b).oneMinus().mul(rider)
  const ink = mix(color(0x0a0920), color(0x721633), hair)
  const edge = border.mul(0.84).max(contour.mul(1.3)).clamp()
  const inside = crease.mul(mix(0.894, 0.746, rider))
  const opacity = inside.max(edge)
  return { paint, ink, opacity, rider, displacement }
}
