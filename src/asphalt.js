import * as T from 'three/webgpu'
import {
  attribute,
  normalWorldGeometry,
  dot,
  float,
  positionWorld,
  screenUV,
  uniform,
  texture,
  vec2,
  vec3,
  mix,
  smoothstep,
  exp,
  abs,
  max,
  fract,
} from 'three/tsl'
import { markings, grit, puddles } from './paint'
import { cut, steps } from './bands'

export function roadway(reflection, terrain, aggregate, course) {
  const progress = uniform(0),
    lane = uniform(0),
    leanOffset = uniform(0),
    lamp = uniform(new T.Color()),
    haze = uniform(new T.Color()),
    skew = uniform(0.67),
    angle = uniform(0),
    reach = uniform(1)
  const x = positionWorld.x,
    z = positionWorld.z.sub(x.pow2().mul(course.bend)),
    s = x.add(progress)
  const v = z.div(6.5).add(0.5)
  const paint = markings()
  const mark = texture(paint, vec2(s.div(48), v))
  const brush = puddles()
  const strokes = texture(brush, vec2(s.div(24), v))
  const noise = grit()
  const n = texture(noise, vec2(s.div(12), z.div(6.5)))
  const wear = attribute('wear', 'vec3')
  const patched = wear.x
  const crater = wear.y
  const worn = wear.z
  const rock = texture(aggregate, vec2(s, z).div(2.4))
  const micro = rock.xy.mul(2).sub(1)
  const rough = rock.a.add(n.g.sub(0.5).mul(0.32)).sub(crater.mul(0.24))
  const grade = normalWorldGeometry.xz
  const slope = dot(grade, vec2(-0.71, 0.69))
  const grain = rock.b.sub(0.5)
  const chipped = grain.mul(worn.mul(1.6).add(0.9)).add(micro.x.mul(0.24))
  const specular = cut(slope.add(micro.y.mul(0.135)), 0.094)

  const wet = cut(
    n.g.add(strokes.r.mul(0.089)).add(crater.mul(0.34)).sub(rough.sub(0.68).mul(0.15)),
    0.535,
    0.009,
  )
  const fleck = strokes.g.add(strokes.b.mul(0.48)).add(strokes.r.mul(0.17))
  const wobble = n.b
    .sub(0.5)
    .mul(0.069)
    .add(micro.y.mul(0.042).add(grade.y.mul(0.189)))
    .add(strokes.g.mul(0.027))
  const uv = vec2(screenUV.x, screenUV.y.oneMinus()).add(
    vec2(micro.x.mul(0.044).add(grade.x.mul(0.12)), wobble),
  )
  const mirror = texture(reflection, uv).rgb
  const stripe = mark.r
  const grooves = max(0, mark.b.sub(mark.g))
  const pigment = mix(vec3(0.966, 0.254, 0.033), vec3(0.61, 0.823, 0.986), smoothstep(0.48, 0.806, mark.g))
  const phase = s.add(skew.mul(z.add(2.21))).add(3.7)
  const mod = abs(fract(phase.div(12).add(0.5)).sub(0.5)).mul(12)
  const broad = exp(z.add(1.3).pow2().mul(-0.098))
  const light = mod.add(wobble.mul(6)).sub(fleck.mul(0.96)).add(z.add(1.3).abs().mul(0.225))
  const pool = steps(light, float(0.204), float(0.076), float(0.005), 0.357, 1.57)
  const scratch = strokes.b.mul(0.231).add(strokes.g.mul(0.06)).add(strokes.r.mul(0.012))
  const wetTint = mix(vec3(0.008, 0.011, 0.047), vec3(0.022, 0.036, 0.094), wet)
  const shadowTint = haze.mul(wet.mul(0.036).add(0.012)).add(lamp.mul(strokes.r).mul(0.013))
  const laneRut = exp(abs(z).sub(1.52).pow2().mul(-3.6))
  const repairShade = patched.mul(0.39).add(worn.mul(0.42)).add(crater.mul(0.72)).clamp(0, 0.84)
  const roughTint = wetTint
    .add(shadowTint)
    .mul(repairShade.oneMinus())
    .mul(laneRut.mul(0.144).oneMinus())
    .mul(chipped.mul(0.84).add(1))
  const gravel = specular.mul(lamp).mul(worn.mul(0.139).add(crater.mul(0.111)).add(0.022))
  const field = roughTint
    .add(gravel)
    .add(lamp.mul(scratch.add(pool).mul(broad)).mul(crater.mul(0.8).oneMinus()))
  const line = stripe
    .mul(pigment)
    .mul(pool.mul(1.17).add(0.35))
    .mul(n.r.mul(0.13).add(grain.mul(0.6)).add(0.917))
  const luminance = mirror.r.max(mirror.g).max(mirror.b)
  const wash = mirror.div(luminance.max(0.013))
  const shimmer = steps(luminance, float(0.0), float(0.056), float(0.172), 0.157, 0.788)
  const bounce = wash
    .mul(shimmer)
    .mul(wet.mul(0.26).add(fleck.mul(0.81)).add(0.18).add(crater.mul(0.66)).sub(rough.sub(0.68).mul(0.452)))
  const seam = smoothstep(2.99, 3.25, abs(z))
  const slot = abs(fract(s.div(1.5).add(0.5)).sub(0.5))
  const railGlow = cut(slot, 0.118).oneMinus().mul(seam).mul(0.202)
  const depression = crater.mul(0.7).add(worn.mul(0.29)).clamp()
  const rimLight = cut(slope, 0.081).mul(worn.add(crater).clamp())
  const facet = vec3(0.148, 0.157, 0.243)
    .mul(worn)
    .mul(grain.add(0.54))
    .add(lamp.mul(rimLight.mul(0.14)))
  const surface = field
    .add(bounce.mul(stripe.oneMinus()))
    .add(line.mul(depression.oneMinus()))
    .add(facet)
    .mul(grooves.mul(0.95).oneMinus())
    .mul(seam.mul(0.89).oneMinus())
    .add(railGlow.mul(lamp))
  const l = z.sub(lane).add(x.mul(angle))
  function oval(dx, dz, length, width, arm) {
    return exp(
      x
        .div(0.75)
        .sub(dx)
        .div(length)
        .pow2()
        .add(l.sub(leanOffset.mul(arm)).div(0.75).sub(dz).div(width).pow2())
        .negate(),
    )
  }
  const contact = oval(-0.104, 0.052, 1.62, 0.515, 0.48)
  const shadow = steps(contact, float(1), float(0.48), float(0.1), 0.254, 0.477)
    .mul(oval(-1.013, 0, 0.65, 0.31, -0.083).mul(0.97).oneMinus())
    .mul(oval(1.035, 0, 0.59, 0.274, -0.055).mul(0.97).oneMinus())
  const along = x.div(reach)
  const beamWidth = max(0.09, along.mul(0.223).sub(0.123))
  const offset = l.sub(leanOffset.mul(0.738)).div(beamWidth)
  const cone = offset
    .abs()
    .add(along.sub(2.68).abs().mul(0.161))
    .add(max(0, along.sub(3.06)).mul(0.116))
  const head = cut(x, 1.004).mul(cut(cone.sub(strokes.g.mul(0.14)), 1.13).oneMinus())
  const hot = cut(cone.sub(fleck.mul(0.199)), 0.696).oneMinus()
  const beam = vec3(0.097, 0.58, 1)
    .mul(head)
    .mul(hot.mul(0.255).add(0.143).add(strokes.b.mul(0.82)).add(strokes.g.mul(0.23)))
  const tail = oval(-2.36, 0.076, 1.392, 0.421, 0.806).max(oval(-3.13, 0.064, 1.924, 0.076, 0.806))
  const halo = steps(tail, float(0), float(0.109), float(0.421), 0.124, 0.524)
  const red = vec3(1, 0.024, 0.014).mul(halo.add(tail.mul(fleck).mul(0.42)))
  const material = new T.MeshBasicNodeMaterial({ fog: false })
  material.positionNode = course.deformed
  material.colorNode = surface.add(beam.add(red).mul(depression.mul(0.56).oneMinus())).mul(shadow)
  const { group: mesh, advance } = terrain.road(material)
  return {
    mesh,
    dispose() {
      paint.dispose()
      brush.dispose()
      noise.dispose()
    },
    update(d, bikeZ, yaw, azimuth, accent, sky, pitch, heave, lean) {
      advance(d)
      progress.value = d % 48
      reach.value = 1 + pitch * 3.3 + heave * 0.62
      leanOffset.value = Math.sin(lean)
      lane.value = bikeZ
      angle.value = yaw
      lamp.value.copy(accent)
      haze.value.copy(sky)
      skew.value = Math.tan(azimuth)
    },
  }
}
