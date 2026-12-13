import * as T from 'three/webgpu'
import {
  attribute,
  modelWorldMatrix,
  positionGeometry,
  varying,
  vec4,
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

export function roadway(reflection, terrain, aggregate, course, lights) {
  const progress = uniform(0),
    lane = uniform(0),
    leanOffset = uniform(0),
    lamp = uniform(new T.Color()),
    haze = uniform(new T.Color()),
    angle = uniform(0),
    texel = uniform(new T.Vector2()),
    elevation = uniform(0)
  const roadPoint = varying(modelWorldMatrix.mul(vec4(positionGeometry, 1)).xz)
  const x = roadPoint.x,
    z = roadPoint.y,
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
  const ripple = vec2(micro.x.mul(0.049).add(grade.x.mul(0.28)), wobble.mul(1.96).add(grade.y.mul(0.36)))
  const roughness = rough.mul(0.96).add(0.51).sub(wet.mul(0.54)).clamp(0.25, 1.5)
  const uv = vec2(screenUV.x, screenUV.y.oneMinus().sub(positionWorld.y.mul(elevation))).add(
    ripple.mul(texel).mul(roughness),
  )
  const spread = vec2(0.012, 0.061).mul(roughness).mul(texel)
  const mirror = texture(reflection, uv)
    .rgb.mul(0.42)
    .add(texture(reflection, uv.add(spread)).rgb.mul(0.22))
    .add(texture(reflection, uv.sub(spread)).rgb.mul(0.22))
    .add(texture(reflection, uv.add(spread.mul(vec2(-1.53, 2.2)))).rgb.mul(0.07))
    .add(texture(reflection, uv.sub(spread.mul(vec2(-1.53, 2.2)))).rgb.mul(0.07))
  const stripe = mark.r
  const grooves = max(0, mark.b.sub(mark.g))
  const pigment = mix(vec3(0.966, 0.254, 0.033), vec3(0.61, 0.823, 0.986), smoothstep(0.48, 0.806, mark.g))
  const pool = lights.pool(positionWorld).mul(0.101)
  const broad = exp(z.add(1.3).pow2().mul(-0.098))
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
    .mul(pool.mul(1.17).add(0.465))
    .mul(n.r.mul(0.13).add(grain.mul(0.6)).add(0.917))
  const reflectance = wet
    .mul(0.174)
    .add(0.061)
    .add(fleck.mul(0.168))
    .add(crater.mul(0.144))
    .sub(rough.sub(0.66).mul(0.157))
    .clamp(0.038, 0.46)
    .mul(stripe.mul(0.81).oneMinus())
  const bounce = mirror.div(mirror.mul(0.235).add(1)).mul(reflectance)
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
  const sparkle = fleck.mul(0.55).add(chipped.mul(0.82)).add(stripe.mul(0.31)).add(0.88).clamp(0.23, 2.14)
  const spill = lights.road(positionWorld, sparkle).mul(depression.mul(0.56).oneMinus())
  const material = new T.MeshBasicNodeMaterial({ fog: false })
  material.positionNode = course.deformed
  material.colorNode = surface.mul(shadow).add(spill).add(bounce)
  const { group: mesh, advance } = terrain.road(material)
  return {
    mesh,
    dispose() {
      paint.dispose()
      brush.dispose()
      noise.dispose()
    },
    update(d, model, accent, sky, pitch, width, height) {
      advance(d)
      progress.value = d % 48
      texel.value.set(1 / width, 1 / height)
      elevation.value = Math.cos(pitch) / height
      leanOffset.value = Math.sin(model.rotation.x)
      lane.value = model.position.z
      angle.value = model.rotation.y
      lamp.value.copy(accent)
      haze.value.copy(sky)
    },
  }
}
