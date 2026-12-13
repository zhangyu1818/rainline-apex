import { lighting } from './lighting'
import { course } from './bend'
import { celPaint } from './cel'
import { drawLines } from './ink'
import { hairMotion } from './hair'
import * as T from 'three/webgpu'
import { fxaa } from 'three/addons/tsl/display/FXAANode.js'
import { renderOutput, pass, smoothstep, mix, abs, vec4, screenUV, float } from 'three/tsl'
import { ao } from 'three/addons/tsl/display/GTAONode.js'
import { bloom } from 'three/addons/tsl/display/BloomNode.js'
import { gaussianBlur } from 'three/addons/tsl/display/GaussianBlurNode.js'
import { pavement } from './pavement'
import { suspension } from './suspension'
import { roadway } from './asphalt'
import { districts } from './districts'
import { distance as traveled, speed, length, bearing } from './route'
import { motion } from './particles'

const { cos, sin, PI } = Math
const omega = (PI * 2) / 60
const focus = new T.Vector3()
const view = new T.Vector3()
const size = new T.Vector2()
function lens(gl, scene, camera, lights) {
  const pipeline = new T.RenderPipeline(gl)
  const world = pass(scene, camera, { samples: 4 })
  const frame = world.getTextureNode()
  const distance = world
    .getTextureNode('depth')
    .r.mul(camera.far - camera.near)
    .add(camera.near)
  const { paint, ink, opacity, rider, displacement } = drawLines(world, frame)
  const occlusion = ao(world.getTextureNode('depth'), null, camera)
  occlusion.resolutionScale = 0.54
  occlusion.radius.value = 0.49
  occlusion.thickness.value = 0.61
  occlusion.samples.value = 8
  const ambient = gaussianBlur(occlusion.getTextureNode(), 0.94, 2)
  const offAxis = screenUV.y.sub(0.5).abs()
  const defocus = smoothstep(
    1.36,
    5.44,
    abs(distance.sub(28))
      .mul(0.66)
      .add(offAxis.mul(6.4))
      .add(abs(screenUV.x.sub(0.5)).pow2().mul(5.4)),
  )
  const miniature = gaussianBlur(frame, 1.38, 3, { resolutionScale: 0.5 })
  const glare = bloom(frame, 0.097, 0.16, 1.45)
  glare.setResolutionScale(0.375)
  const edge = screenUV.sub(0.5).mul(1.34).length().pow2()
  const shade = float(1.02).sub(edge.mul(0.38))
  const lit = mix(paint, miniature.rgb, defocus.mul(0.175).mul(rider.oneMinus())).mul(
    ambient.r.mul(0.34).add(0.66),
  )
  const scatter = lights.volume(distance)
  const grading = mix(lit, ink, opacity).add(scatter).add(glare.rgb).mul(shade).mul(0.96).add(0.001)
  pipeline.outputColorTransform = false
  pipeline.outputNode = fxaa(renderOutput(vec4(grading, 1)))
  return {
    run(velocity, width, height, azimuth, pitch) {
      const span = velocity * 0.0079
      const x = cos(azimuth),
        y = -sin(azimuth) * sin(pitch)
      displacement.value.set((x * span) / width, (y * span) / height)
      pipeline.render()
    },
    dispose() {
      pipeline.dispose()
      world.dispose()
      occlusion.dispose()
      ambient.dispose()
      miniature.dispose()
      glare.dispose()
    },
  }
}

export function director(gl, scene, camera, model, textures) {
  gl.shadowMap.type = T.PCFShadowMap
  gl.toneMapping = T.NoToneMapping
  gl.toneMappingExposure = 1.04
  scene.background = new T.Color(0x081a30)
  scene.fog = new T.Fog(0x122b47, 28.6, 43)
  const mirrorCam = camera.clone()
  mirrorCam.layers.set(1)
  const reflection = new T.RenderTarget(640, 360, { type: T.HalfFloatType })
  const helmet = model.getObjectByName('Helmet')
  const lids = []
  const blinks = [
    2.56, 6.1, 11.91, 16.33, 19.68, 22.45, 26.95, 30.21, 34.71, 39.63, 43.38, 47.19, 52.54, 55.86, 58.49,
  ]
  helmet.traverse((o) => {
    if (o.morphTargetDictionary?.Blink !== undefined) lids.push(o)
  })
  const post = model.getObjectByName('Pylon')
  const bend = course()
  const posture = new T.Vector4()
  const terrain = pavement()
  const lights = lighting(bend)
  const road = roadway(reflection.texture, terrain, textures.road, bend, lights)
  scene.add(road.mesh)
  model.traverse((obj) => {
    obj.layers.enable(1)
  })
  scene.add(model)
  const back = model.getObjectByName('RearRotor')
  const front = model.getObjectByName('FrontRotor')
  const rearRate = ((2 * PI) / length) * Math.round(length / (2 * PI * back.position.y))
  const frontRate = ((2 * PI) / length) * Math.round(length / (2 * PI * front.position.y))
  const surfaces = {}
  model.traverse((o) => {
    if (o.material) surfaces[o.material.name] = o.material.normalMap
  })
  const cel = celPaint(model, posture, lights)
  post.removeFromParent()
  const city = districts(scene, post, surfaces, textures)
  bend.apply(scene)
  const glass = lens(gl, scene, camera, lights)
  const distance = 28
  const pose = suspension(model, terrain.heightAt, posture)
  const rain = motion(scene, terrain.pits, pose.chassisAt, bend, lights)
  model.updateMatrixWorld(true)
  const hair = hairMotion(model, helmet, pose)
  let width = 0,
    height = 0
  function frameRoad(azimuth, pitch, shot) {
    gl.getDrawingBufferSize(size)
    const ratio = size.x / size.y
    height = Math.max(5.45 / ratio, 8.28 * Math.max(0.91, (1.73 / ratio) ** 0.26))
    focus.set(0.742 * T.MathUtils.smoothstep(ratio, 0.28, 1.31), 0.946, -0.185)
    if (shot === 1) {
      height = 2.82
      focus.set(0.105, 0.77, model.position.z + Math.sin(model.rotation.x) * 0.388)
    } else if (shot === 2) {
      height = 5.89
      focus.set(-0.474, 1.071, -1.626)
    } else if (shot === 3) {
      height = 4.633
      focus.set(-0.643, 1.404, -4.212)
    }
    width = height * ratio
    view.set(-sin(azimuth) * cos(pitch), sin(pitch), cos(azimuth) * cos(pitch))
    camera.position.copy(focus).addScaledVector(view, distance)
    camera.lookAt(focus)
    camera.left = -width / 2
    camera.right = width / 2
    camera.top = height / 2
    camera.bottom = -height / 2
    camera.zoom = 1
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    mirrorCam.projectionMatrix.copy(camera.projectionMatrix)
    mirrorCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
    mirrorCam.position.copy(camera.position)
    mirrorCam.position.y *= -1
    mirrorCam.lookAt(focus.x, -focus.y, focus.z)
    mirrorCam.updateMatrixWorld()
    reflection.setSize(Math.max(1, Math.floor(size.x * 0.5)), Math.max(1, Math.floor(size.y * 0.5)))
  }
  function draw(t, shot = 0) {
    const elapsed = omega * t
    const d = traveled(t)
    bend.update(d)
    const azimuth = 0.65 - bearing(d) + 0.012 * sin(2 * elapsed)
    const pitch = 0.709 + 0.041 * sin(3 * elapsed)
    const velocity = speed(t)
    const { accent, sky, zone, lamps } = city(d)
    hair(t)
    frameRoad(azimuth, pitch, shot)
    back.rotation.z = -d * rearRate - model.rotation.z
    front.rotation.z = -d * frontRate - model.rotation.z
    const blink = blinks.reduce((amount, center) => {
      const phase = ((t % 60) - center) / (t % 60 < center ? 0.078 : 0.132)
      return Math.max(amount, 1 - T.MathUtils.smoothstep(Math.abs(phase), 0.095, 1))
    }, 0)
    for (const lid of lids) lid.morphTargetInfluences[lid.morphTargetDictionary.Blink] = blink
    const pulse = lamps.reduce((level, x) => Math.max(level, Math.exp(-x * x * 0.19)), 0) * 2 - 1
    cel(accent, cos(elapsed * 14) * 0.76 + 0.24 * pulse, elapsed)
    scene.fog.color.copy(sky).multiplyScalar(0.16)
    scene.background.copy(sky).multiplyScalar(0.135)
    lights.update(t, d, model, camera, width, height, lamps)
    rain(t, d, model, velocity)
    road.update(d, model, accent, sky, pitch, width, height)
    gl.setRenderTarget(reflection)
    gl.render(scene, mirrorCam)
    gl.setRenderTarget(null)
    glass.run(shot ? velocity * 0.214 : velocity, width, height, azimuth, pitch)
    return zone
  }
  function dispose() {
    glass.dispose()
    reflection.dispose()
    bend.dispose()
    hair.dispose()
    road.dispose()
    const resources = new Set(Object.values(textures))
    scene.traverse((obj) => {
      if (obj.isInstancedMesh) obj.dispose()
      if (obj.geometry) resources.add(obj.geometry)
      if (obj.material) {
        resources.add(obj.material)
        for (const entry of Object.values(obj.material)) if (entry?.isTexture) resources.add(entry)
      }
    })
    for (const r of resources) r.dispose()
    scene.clear()
  }
  return { draw, dispose }
}
