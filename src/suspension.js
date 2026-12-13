import * as T from 'three/webgpu'
import { rollMotion } from './roll.js'
import { path, distance, heading } from './route.js'

const { sin, cos, sqrt, atan2, min, max, floor, PI } = Math
const hz = 480
const frontLever = 0.77625,
  rearLever = -0.7575,
  seatLever = -0.26
const dt = 1 / hz
const steps = 60 * hz
const stride = 6
export function solveRide(heightAt) {
  const samples = new Float32Array(steps * stride)
  const bodyMass = 168,
    inertia = 61,
    riderMass = 61,
    frontMass = 16,
    rearMass = 21
  const staticFront =
    9.81 *
    (frontMass + (-rearLever * bodyMass + (seatLever - rearLever) * riderMass) / (frontLever - rearLever))
  const staticRear = 9.81 * (bodyMass + riderMass + frontMass + rearMass) - staticFront
  let heave = 0,
    pitch = 0,
    rider = 0,
    front = 0,
    rear = 0
  let vh = 0,
    vp = 0,
    vr = 0,
    vf = 0,
    vb = 0
  function contact(s, z, r) {
    let y = heightAt(s, z)
    for (const x of [-0.09, -0.045, 0.045, 0.09]) y = max(y, heightAt(s + x, z) - (x * x) / (2 * r))
    return y
  }
  for (let i = -4 * hz; i < steps; i++) {
    const t = i * dt,
      d = distance(t),
      lane = path(t),
      yaw = heading(t)
    const roadFront = contact(d + frontLever * cos(yaw), lane - frontLever * sin(yaw), 0.3075)
    const roadRear = contact(d + rearLever * cos(yaw), lane - rearLever * sin(yaw), 0.33375)
    const df = front - heave - frontLever * pitch,
      dr = rear - heave - rearLever * pitch
    const forward = 26000 * df + 1830 * (vf - vh - frontLever * vp)
    const aft = 31000 * dr + 2360 * (vb - vh - rearLever * vp)
    const seat = 20300 * (rider - heave - seatLever * pitch) + 1160 * (vr - vh - seatLever * vp)
    const tf = max(-staticFront, 186000 * (roadFront - front) - 130 * vf)
    const tr = max(-staticRear, 208000 * (roadRear - rear) - 154 * vb)
    if (i >= 0) {
      const k = i * stride
      samples[k] = heave
      samples[k + 1] = pitch
      samples[k + 2] = rider - heave - seatLever * pitch
      samples[k + 3] = max(front, roadFront - 0.0045) - heave - frontLever * pitch
      samples[k + 4] = max(rear, roadRear - 0.005) - heave - rearLever * pitch
      samples[k + 5] = -seat / riderMass
    }
    vh += ((forward + aft + seat) * dt) / bodyMass
    vp += ((forward * frontLever + aft * rearLever + seat * seatLever) * dt) / inertia
    vr -= (seat * dt) / riderMass
    vf += ((tf - forward) * dt) / frontMass
    vb += ((tr - aft) * dt) / rearMass
    heave += vh * dt
    pitch += vp * dt
    rider += vr * dt
    front += vf * dt
    rear += vb * dt
  }
  const frame = new Float64Array(stride)
  return (time) => {
    const tick = time * hz
    const i = floor(tick)
    const k = (((i % steps) + steps) % steps) * stride
    const n = (k + stride) % samples.length
    const f = tick - i
    for (let j = 0; j < stride; j++) frame[j] = samples[k + j] * (1 - f) + samples[n + j] * f
    return frame
  }
}

const profile = [
  [0.28, 0.002],
  [0.54, 0.01],
  [0.78, 0.033],
  [0.94, 0.08],
  [1, 0.123],
]
function tyreLift(r, w, lean) {
  const a = Math.abs(sin(lean)) * w
  const b = cos(lean) * r
  let lift = 0
  for (const [l, h] of profile) lift = max(lift, a * l - b * h)
  return lift
}

export function suspension(model, heightAt, posture = new T.Vector4()) {
  const roll = rollMotion()
  const ride = solveRide(heightAt)
  const front = model.getObjectByName('FrontRotor'),
    rear = model.getObjectByName('RearRotor')
  const fork = model.getObjectByName('FrontSlider'),
    arm = model.getObjectByName('Swingarm')
  const shock = model.getObjectByName('ShockLink')
  const strut = new T.Group()
  strut.position.copy(shock.position)
  model.add(strut)
  strut.add(shock)
  shock.position.set(0, 0, 0)
  const f0 = front.position.clone(),
    r0 = rear.position.clone()
  const rearVector = r0.clone().sub(arm.position)
  const lower = new T.Vector3(-0.60375, 0.429, 0).sub(arm.position)
  const joint = lower.clone().add(arm.position).sub(strut.position)
  const springLength = joint.length()
  const rest = atan2(joint.y, joint.x)
  shock.rotation.z = -rest
  strut.rotation.z = rest
  const helmet = model.getObjectByName('Helmet')
  const restHead = helmet.position.clone()
  function pose(t) {
    const elapsed = (t * PI) / 30
    const [lean, hips, shoulders, neck, tuck, steer] = roll(t)
    const yaw = heading(t)
    const [h, pitch, seat, f, b, riderAcceleration] = ride(t)
    const frontLift = tyreLift(f0.y, 0.08355, lean)
    const rearLift = tyreLift(r0.y, 0.12055, lean)
    const side = (frontLift + rearLift) * 0.5
    const correction = (frontLift - rearLift) / (1.534 * cos(lean))
    model.position.set(0, h + side + 0.0004, path(t))
    model.rotation.set(lean, yaw, pitch + correction, 'YXZ')
    const travel = f / cos(lean)
    front.position.set(f0.x - 0.421 * travel, f0.y + travel, 0)
    fork.position.copy(front.position)
    front.rotation.y = -steer
    fork.rotation.y = -steer
    const dy = rearVector.y + b / cos(lean)
    const dx = -sqrt(max(0.01, rearVector.lengthSq() - dy * dy))
    const angle = atan2(rearVector.x * dy - rearVector.y * dx, rearVector.x * dx + rearVector.y * dy)
    arm.rotation.z = angle
    rear.position.set(arm.position.x + dx, arm.position.y + dy, 0)
    joint.set(lower.x * cos(angle) - lower.y * sin(angle), lower.y * cos(angle) + lower.x * sin(angle), 0)
    joint.add(arm.position).sub(strut.position)
    strut.rotation.z = atan2(joint.y, joint.x)
    strut.scale.x = joint.length() / springLength
    const flex = min(0.017, max(-0.017, seat))
    const breath = sin(elapsed * 6) * 0.003
    posture.set(hips, shoulders, tuck, flex * 0.7 + breath)
    helmet.position.set(
      restHead.x + 0.028 * tuck,
      restHead.y + flex * 0.78 + breath - 0.034 * tuck,
      restHead.z + shoulders + 0.025 * (neck - lean),
    )
    helmet.rotation.y = -0.074 + 1.14 * yaw - 0.19 * neck
    helmet.rotation.x = -lean * 0.43 + 0.13 * (neck - lean)
    helmet.rotation.z = 0.051 + 0.018 * cos(elapsed * 6) - flex * 0.54 - 0.046 * tuck
    return riderAcceleration
  }
  pose.tailAt = (t, point) => {
    const lean = roll(t)[0]
    const [h, pitch] = ride(t)
    const yaw = heading(t)
    const lift = 0.5 * (tyreLift(f0.y, 0.08355, lean) + tyreLift(r0.y, 0.12055, lean))
    const y = 0.906 * cos(pitch) - 1.131 * sin(pitch)
    return point.set(
      -1.131 * cos(pitch) - 0.906 * sin(pitch),
      h + lift + 0.0004 + y * cos(lean),
      path(t) + y * sin(lean) * cos(yaw) + 1.131 * sin(yaw),
    )
  }
  return pose
}
