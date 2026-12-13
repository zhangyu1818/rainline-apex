import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pavement } from '../src/pavement.js'
import { rollMotion } from '../src/roll.js'
import { path, distance, speed, bank, length, curvature, heading } from '../src/route.js'
import { solveRide } from '../src/suspension.js'

const bin = readFileSync('model/Rainline-07.glb')
const gltf = JSON.parse(bin.toString('utf8', 20, 20 + bin.readUInt32LE(12)))
const inks = JSON.parse(readFileSync('model/inks.json', 'utf8'))
for (const material of gltf.materials) {
  assert(material.normalTexture, material.name)
  assert(inks[material.name], material.name)
}
for (const name of [
  'FrontSlider',
  'FrontRotor',
  'RearRotor',
  'Swingarm',
  'ShockLink',
  'Helmet',
  'Rider',
  'Hair',
]) {
  assert(
    gltf.nodes.some((n) => n.name === name && n.children?.length),
    name,
  )
}
const { heightAt, pits } = pavement()
const ride = solveRide(heightAt)
const roll = rollMotion()
assert.deepEqual(roll(60).slice(), roll(0))
for (const fn of [path, speed, heading, bank]) assert(Math.abs(fn(60) - fn(0)) < 1e-9)
assert.equal(pits.length, 26)
let left = 0,
  right = 0,
  lowSpeed = Infinity,
  highSpeed = 0,
  cornerTime = 0,
  changes = 0,
  lastLane = 1
let peaks = Array(4).fill(0),
  peakTime = Array(4).fill(0)
assert(Math.abs(distance(60) - distance(0) - length) < 1e-8)
assert.deepEqual(ride(60).slice(), ride(0))
assert(solveRide(() => 0)(12).every((value) => value === 0))
for (let s = 0; s <= length; s += 12) {
  for (const z of [-3, -1.5, 0, 1.5, 3])
    assert(Math.abs(heightAt(s - 1e-8, z) - heightAt(s + 1e-8, z)) < 1e-6)
}
let low = Infinity,
  high = -Infinity,
  maxPitch = 0
for (let i = 0; i <= 60 * 480; i++) {
  const t = i / 480
  const pose = roll(t)
  assert(pose.every(Number.isFinite))
  const [lean, hips, shoulders, head, , steer, rate] = pose
  assert(Math.abs(path(t)) < 2.4 && Math.abs(bank(t)) < 0.76)
  assert(Math.abs(lean) < 0.75 && Math.abs(rate) < 1.6 && Math.abs(steer) < 0.018)
  assert(Math.abs(path(t) + 1.47 * Math.sin(lean) + shoulders) < 2.45)
  if (t < 2) {
    for (const [k, v] of [lean, hips, shoulders, head].entries()) {
      if (Math.abs(v) > peaks[k]) {
        peaks[k] = Math.abs(v)
        peakTime[k] = t
      }
    }
  }
  if (Math.abs(lean) > (25 * Math.PI) / 180) cornerTime += 1 / 480
  if (path(t) * lastLane < -0.4) {
    changes++
    lastLane *= -1
  }
  left = Math.min(left, lean)
  right = Math.max(right, lean)
  lowSpeed = Math.min(lowSpeed, speed(t))
  highSpeed = Math.max(highSpeed, speed(t))
  if (distance(t) > 332 && distance(t) < 600) assert.equal(Math.abs(curvature(distance(t))), 0)
  const state = ride(t)
  assert(state.every(Number.isFinite))
  const [heave, pitch, , front, rear] = state
  low = Math.min(low, heave)
  high = Math.max(high, heave)
  maxPitch = Math.max(Math.abs(pitch), maxPitch)
  assert(Math.abs(front) < 0.1 && Math.abs(rear) < 0.1)
}
for (const hole of pits) {
  assert(Math.abs(distance(hole.t) - hole.s) < 1e-6)
  assert(Math.abs(path(hole.t) - hole.z) < hole.rz)
  assert(heightAt(hole.s, hole.z) < heightAt(hole.s - 2.4, hole.z))
}
assert(high - low > 0.01 && maxPitch > 0.002)
assert.equal(changes, 14)
assert(left < -0.65 && right > 0.68 && cornerTime > 12)
assert(lowSpeed > 29 && highSpeed > 46 && highSpeed < 48)
assert(peakTime[0] < peakTime[1] && peakTime[1] < peakTime[2] && peakTime[2] < peakTime[3])
console.log('已验证材质、关节、路面连续性、左右压弯、骑手动作时差和整圈悬挂响应')
console.log(
  '车速 km/h',
  lowSpeed * 3.6,
  highSpeed * 3.6,
  '侧倾角 °',
  (left * 180) / Math.PI,
  (right * 180) / Math.PI,
  '首弯动作峰值',
  peakTime,
)
console.log(
  '轨迹上的主坑数',
  pits.length,
  '车架垂向范围 mm',
  low * 1000,
  high * 1000,
  '最大俯仰角 °',
  (maxPitch * 180) / Math.PI,
)
