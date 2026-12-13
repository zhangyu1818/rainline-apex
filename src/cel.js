import { ridingPose } from './bend'
import * as T from 'three/webgpu'
import {
  cameraViewMatrix,
  color,
  dot,
  float,
  mix,
  normalMap,
  normalViewGeometry,
  positionLocal,
  positionWorld,
  sin,
  smoothstep,
  texture,
  uniform,
  uv,
  vec2,
  vec3,
} from 'three/tsl'
import { cut, steps } from './bands'
import inks from '../model/inks.json'

const gate = (x, limit, soft = 0.026) => smoothstep(limit - soft, limit + soft, x)
const band = (x, center, w, soft = 0.009) => gate(x.sub(center).abs(), w, soft).oneMinus()
const inkColor = (h) => color(parseInt(h, 16))
const edgeWeights = {
  face: 0.26,
  detail: 0.1,
  iris: 0.08,
  hair: 0.17,
  silk: 0.035,
  lamp: 0.13,
  cloth: 0.52,
  hide: 0.5,
}

function face([dark, shade, base, glint], n, map) {
  const f = positionLocal.div(0.59775)
  const h = f.y.add(1.57)
  const side = f.z.abs()
  const brow = gate(h.add(f.z.mul(0.098)).add(sin(f.z.mul(47)).mul(0.004)), 1.564, 0.0012)
  const temple = gate(side.add(h.sub(1.45).mul(0.07)), 0.106, 0.002)
  const jaw = gate(h.sub(side.mul(0.48)), 1.327, 0.0012).oneMinus()
  const nose = gate(n.y, -0.36, 0.012)
    .oneMinus()
    .mul(gate(side, 0.026, 0.002).oneMinus())
  const shadeMask = brow.max(temple).max(jaw).max(nose)
  const skin = mix(base, shade, shadeMask)
  const blushTint = map.rgb.div(vec3(0.96, 0.57, 0.345)).clamp(0.58, 1.09)
  const painted = skin.mul(mix(vec3(1), blushTint, 0.61))
  const noseDot = band(h, 1.465, 0.003, 0.0008).mul(band(side, 0.003, 0.003, 0.001))
  const rim = gate(f.z, 0.123, 0.002).mul(gate(h, 1.419, 0.002))
  return mix(mix(painted, dark, gate(side, 0.139, 0.002)), glint, rim.max(noseDot))
}

function hair([dark, shade, base, glint], n, front, nearHead, map) {
  const u = uv().x
  const t = nearHead ? u : positionLocal.x.negate().add(0.12)
  const y = positionLocal.y
  const fibers = map.r.mul(0.48).add(map.g.mul(0.52))
  const light = n.y.mul(0.52).add(n.z.mul(0.18)).add(n.x.mul(0.09))
  const loft = nearHead ? float(0.01) : y.sub(1.24).mul(3.9).add(t.mul(0.309))
  const tone = light.mul(0.52).add(loft).add(front.mul(0.083))
  const colors = steps(tone, dark, shade, base, -0.28, 0.176).mul(fibers.mul(0.14).add(0.914))
  const sweep = nearHead
    ? u
    : t
        .add(sin(y.mul(11)).mul(0.067))
        .add(n.y.mul(0.017))
        .add(fibers.mul(0.046))
  const broad = cut(sweep.sub(0.381).abs(), 0.053).oneMinus()
  const split = cut(sweep.sub(0.459).abs(), 0.012).oneMinus()
  const reflection = broad.max(split).max(cut(sweep.sub(0.74).abs(), 0.023).oneMinus().mul(0.47))
  const shine = reflection.mul(cut(tone, 0.217)).mul(cut(light, -0.033))
  const tips = cut(u, 0.76).mul(cut(light, 0.19)).mul(0.26)
  return mix(colors, glint, shine.mul(0.91).max(tips))
}

export function celPaint(model, posture, lights) {
  const riding = ridingPose(uniform(posture))
  const light = uniform(new T.Vector3(0.49, 0.77, 0.39).normalize())
  const tint = uniform(new T.Color())
  const pulse = uniform(0)
  const neutral = new T.Color(0xb4edff)
  const cache = new Map()
  function shadeMaterial(original, nearHead) {
    const name = original.name
    const [kind, ...swatches] = inks[name]
    const colors = swatches.map(inkColor)
    const [dark, shade, base, glint] = colors
    const mat = new T.MeshBasicNodeMaterial({ name, fog: false, side: original.side })
    mat.lights = false
    mat.pen = edgeWeights[kind] ?? 0.88
    mat.normalMap = original.normalMap
    mat.map = original.map
    mat.roughnessMap = original.roughnessMap
    if (kind === 'lamp') {
      mat.colorNode = base
        .mul(name === 'Hot filament' ? lights.brake.mul(4.2).add(2.85) : name === 'Arc white' ? 5.1 : 1.02)
        .mul(texture(mat.normalMap).b.mul(0.15).add(0.85))
      return mat
    }
    const map = mat.map ? texture(mat.map) : vec3(1)
    const detail =
      kind === 'alloy'
        ? 0.133
        : kind === 'cloth' || kind === 'hide'
          ? 0.124
          : kind === 'hair'
            ? 0.033
            : 0.069
    const nv = normalMap(texture(mat.normalMap), vec2(detail))
    const n = nv.transformNormalByInverseViewMatrix(cameraViewMatrix)
    const front = normalViewGeometry.z.abs()
    const key = dot(n, light)
    if (kind === 'face') mat.colorNode = face(colors, n, map)
    else if (kind === 'iris') {
      const irisY = positionLocal.y.add(0.028)
      mat.colorNode = mix(
        mix(dark, shade, gate(irisY, 0.002, 0.0018).oneMinus()),
        base,
        gate(irisY, -0.004, 0.001).oneMinus(),
      )
    } else if (kind === 'detail') mat.colorNode = mix(shade, base, gate(key, -0.14))
    else if (kind === 'silk') {
      const warm = n.y.mul(0.44).add(positionLocal.y.sub(1.16).mul(1.82)).add(uv().x.mul(0.24))
      mat.colorNode = steps(warm, shade, base, glint, 0.24, 0.82).mul(map.r.mul(0.15).add(0.903))
    } else if (kind === 'hair') mat.colorNode = hair(colors, n, front, nearHead, map)
    else {
      const panel = kind === 'lacquer' || kind === 'shell'
      const hard = panel || kind === 'alloy' || kind === 'glass'
      const glossy = kind === 'glass' || kind === 'alloy'
      const textureGrain = mat.roughnessMap ? texture(mat.roughnessMap).g : map.r
      const height = positionWorld.y
      const occluded = panel
        ? cut(height.add(positionWorld.x.mul(0.07)), 0.654).oneMinus()
        : cut(height, 0.48).oneMinus()
      const bias = occluded.mul(panel ? 0.284 : 0.141).add(textureGrain.sub(0.5).mul(0.041))
      const tone = key.sub(bias)
      const planes = steps(tone, dark, shade, base, glossy ? 0.073 : 0.016, panel ? 0.573 : 0.472)
      const reflected = nv.y.add(nv.x.mul(0.294)).add(pulse.mul(0.021))
      const stripe = cut(reflected.sub(0.66).abs(), glossy ? 0.126 : 0.063).oneMinus()
      const line = cut(reflected.sub(0.857).abs(), 0.017).oneMinus()
      const pin = cut(dot(nv, vec3(-0.371, 0.646, 0.667)), hard ? 0.944 : 0.973)
      const lower = cut(reflected.add(0.37).abs(), 0.036).oneMinus().mul(cut(nv.x, 0.34))
      const rim = cut(front, hard ? 0.235 : 0.194)
        .oneMinus()
        .mul(cut(n.y.add(n.x.mul(0.34)), 0.1))
      const chosen = cut(nv.x.add(nv.y.mul(0.36)), panel ? 0.182 : -0.422)
      const glintMask = stripe.max(line).mul(chosen).mul(cut(front, 0.3))
      const shine = hard ? glintMask.max(pin).max(lower.mul(glossy ? 0.58 : 0.17)) : pin
      const amount = glossy ? 0.81 : panel ? 0.96 : kind === 'hide' ? 0.58 : 0.225
      const highlights = mix(planes, glint, shine.mul(amount))
      const rimLight = mix(glint, tint, 0.62).mul(pulse.mul(0.135).add(1.13))
      const body = mix(highlights, rimLight, rim.mul(kind === 'tyre' ? 0.19 : panel ? 0.67 : 0.91))
      const ambient = tint.mul(
        cut(n.z.negate(), 0.46)
          .mul(panel ? 0.014 : 0.044)
          .mul(pulse.add(1)),
      )
      mat.colorNode = body.mul(textureGrain.sub(0.5).mul(0.038).add(1)).add(ambient)
    }
    return mat
  }
  model.traverse((obj) => {
    if (!obj.isMesh) return
    const src = obj.material
    const nearHead = obj.parent.name === 'Helmet'
    const city = obj.parent.name === 'Pylon'
    const rider = obj.parent.name === 'Rider'
    const id = src.name + (nearHead ? 'H' : city ? 'P' : rider ? 'R' : '')
    if (!cache.has(id)) cache.set(id, shadeMaterial(src, nearHead))
    obj.material = cache.get(id)
    if (rider) obj.material.positionNode = riding
    if (city) obj.material.pen = -Math.abs(obj.material.pen)
    obj.receiveShadow = false
    obj.castShadow = false
  })
  return (accent, value, angle) => {
    light.value.set(0.47 + 0.074 * Math.sin(angle * 4), 0.812, 0.341 + 0.11 * value).normalize()
    pulse.value = value
    tint.value.copy(accent).lerp(neutral, 0.49)
  }
}
