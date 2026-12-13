import * as T from 'three/webgpu'
import { kit, grid, finishes, rounded, sheet } from './kit'
import { rng } from './paint'

const { sin, cos, PI } = Math
const ink = 0x0a1730,
  black = 0x091021,
  rubber = 0x202940,
  grey = 0x526681,
  silver = 0x95b1bf,
  white = 0xd8e3db
const teal = 0x10647d,
  deep = 0x0a354c,
  ice = 0xa2f7ff,
  signal = 0xff3727,
  copper = 0xff7432,
  brass = 0xe79a54
const section = [
  [0.48, 0.61, 0.92, 1.03],
  [0.62, 0.426, 1.12, 1.18],
  [0.788, 0.265, 1.236, 1.27],
  [1.04, 0.11, 1.339, 1.311],
  [1.28, 0.019, 1.401, 1.388],
  [1.41, 0, 1.425, 1.428],
  [1.53, 0.024, 1.431, 1.486],
  [1.704, 0.12, 1.431, 1.51],
  [1.82, 0.206, 1.431, 1.55],
  [2.04, 0.407, 1.431, 1.588],
  [2.75, 1.112, 1.431, 1.612],
  [3.032, 1.417, 1.421, 1.624],
  [3.153, 1.561, 1.401, 1.634],
  [3.252, 1.703, 1.368, 1.617],
  [3.369, 1.934, 1.301, 1.565],
  [3.464, 2.138, 1.196, 1.493],
  [3.547, 2.337, 1.021, 1.417],
  [3.606, 2.528, 0.784, 1.291],
  [3.648, 2.74, 0.483, 1.19],
  [3.672, 2.865, 0.226, 1.058],
  [3.68, 2.921, 0, 1.002],
]
const mix = (a, b, k) => a + (b - a) * k
function contour(y) {
  let n = 1
  while (n < section.length - 1 && y > section[n][0]) n++
  const a = section[n - 1],
    b = section[n]
  const f = (y - a[0]) / (b[0] - a[0])
  return [mix(a[1], b[1], f), mix(a[2], b[2], f), mix(a[3], b[3], f)]
}
function decals(normal) {
  return sheet(normal, 4, 4, (add) => {
    for (let n = 0; n < 12; n++)
      add('view' + n, (c) => {
        const rand = rng(2591 + n * 567)
        const cool = n % 4 === 1
        const grad = c.createLinearGradient(0, 0, 0, 256)
        grad.addColorStop(0, '#483e4e')
        grad.addColorStop(0.12, cool ? '#baebe3' : '#ffeac6')
        grad.addColorStop(0.6, cool ? '#689db0' : '#eeac68')
        grad.addColorStop(1, '#35344f')
        c.fillStyle = grad
        c.fillRect(0, 0, 512, 256)
        c.fillStyle = '#725556'
        c.fillRect(0, 36, 512, 8)
        c.fillStyle = cool ? '#ddffff' : '#fff8e3'
        c.fillRect(0, 16, 512, 12)
        for (const x of [53, 173, 271, 427]) {
          c.fillStyle = '#645666'
          c.fillRect(x, 53, 97, 89)
          c.fillStyle = '#3c4860'
          c.fillRect(x + 5, 57, 87, 80)
          c.fillStyle = cool ? '#6498af' : '#ffbb74'
          c.fillRect(x + 5, 61, 87, 8)
          c.fillStyle = '#33354b'
          c.fillRect(x, 182, 103, 74)
        }
        for (let k = 0; k < 7; k++) {
          const x = 25 + k * 76
          c.strokeStyle = '#7d6352'
          c.lineWidth = 4
          c.beginPath()
          c.moveTo(x, 34)
          c.lineTo(x, 72)
          c.lineTo(x - 12, 93)
          c.lineTo(x + 12, 93)
          c.lineTo(x, 72)
          c.stroke()
        }
        c.fillStyle = '#aa4140'
        c.fillRect(297, 44, 128, 32)
        c.fillStyle = '#ffe5b1'
        c.font = 'bold 23px sans-serif'
        c.fillText('KIRI   07', 308, 68)
        for (let j = 0; j < 5; j++) {
          if (rand() < 0.53) continue
          const x = 44 + j * 106 + rand() * 23
          const y = 122 + rand() * 57
          c.fillStyle = ['#35253b', '#2d2942', '#482b3a', '#224059'][j % 4]
          c.beginPath()
          c.ellipse(x, y, 26, 32, -0.17, 0, 2 * PI)
          c.fill()
          c.beginPath()
          c.moveTo(x - 17, y + 21)
          c.quadraticCurveTo(x - 55, y + 36, x - 54, 256)
          c.lineTo(x + 67, 256)
          c.quadraticCurveTo(x + 46, y + 20, x + 13, y + 22)
          c.fill()
          c.fillStyle = '#ed935d'
          c.fillRect(x - 17, y + 25, 33, 5)
        }
        for (const x of [121, 384]) {
          c.fillStyle = '#56454e'
          c.fillRect(x, 24, 10, 232)
          c.fillStyle = '#ffe0a0'
          c.fillRect(x + 1, 24, 4, 232)
        }
        c.fillStyle = '#90c6ef43'
        for (const x of [-67, -2, 269, 422]) {
          c.beginPath()
          c.moveTo(x, 0)
          c.lineTo(x + 32, 0)
          c.lineTo(x + 161, 256)
          c.lineTo(x + 129, 256)
          c.fill()
        }
        c.fillStyle = '#16284455'
        c.fillRect(0, 0, 512, 256)
        c.fillStyle = '#f6feff52'
        c.fillRect(5, 4, 502, 6)
      })
    add('route', (c) => {
      c.fillStyle = '#0a0e1a'
      c.fillRect(0, 0, 512, 256)
      c.fillStyle = '#ea4317'
      c.fillRect(18, 29, 148, 198)
      c.fillStyle = '#fff6cd'
      c.font = '900 117px sans-serif'
      c.fillText('07', 22, 167, 136)
      c.fillStyle = '#ffc866'
      c.font = 'bold 97px "Hiragino Sans GB",sans-serif'
      c.fillText('海岸快速', 189, 135, 301)
      c.fillStyle = '#ffb061'
      c.font = 'bold 48px monospace'
      c.fillText('COAST   LINER', 189, 201, 295)
      c.fillStyle = '#1c1c3347'
      for (let j = 0; j < 512; j += 7) c.fillRect(j, 0, 2, 256)
      for (let j = 0; j < 256; j += 7) c.fillRect(0, j, 512, 2)
    })
    for (let n = 0; n < 2; n++)
      add('coach' + n, (c) => {
        c.fillStyle = '#0c374a'
        c.fillRect(0, 0, 512, 256)
        c.fillStyle = '#e5f2db'
        c.font = 'italic 900 155px sans-serif'
        c.fillText('K  /  0' + (n + 1), 19, 156, 454)
        c.fillStyle = '#ffb360'
        c.font = 'bold 43px monospace'
        c.fillText('KIRI   •   TRANSIT', 21, 223, 458)
      })
    add('crest', (c) => {
      c.fillStyle = '#193348'
      c.fillRect(0, 0, 512, 256)
      for (let j = 0; j < 3; j++) {
        c.fillStyle = j === 0 ? '#ff552b' : '#d4f3ff'
        c.beginPath()
        c.moveTo(79 + j * 27, 38 + j * 66)
        c.lineTo(457 - j * 24, 38 + j * 66)
        c.lineTo(265, 101 + j * 57)
        c.fill()
      }
    })
  })
}

function body(k, dir) {
  const { put, beam, wire } = k
  const x = (s) => (dir === 1 ? -40 + s : -s)
  const skin = (q, h, pad = 0) => {
    const [tip, width, length] = contour(h)
    const a = Math.min(1, Math.abs(q)) * PI * 0.5
    const s =
      tip + length - (length + pad) * cos(a) + Math.max(0, Math.abs(q) - 1) * (19.714 - tip - length)
    return [x(s), h, Math.sign(q) * (width + pad) * sin(a)]
  }
  const patch = (q0, q1, h0, h1, pad, color, power = 0, slot, skew = 0) => {
    const g = grid(
      32,
      12,
      (u, v) => skin(mix(q0, q1, u) + v * skew, mix(h0, h1, v), pad),
      dir * (q1 - q0) < 0,
    )
    put(g, 0, 0, 0, 1, 1, 1, color, power, 0, 0, 0, slot)
  }
  const strip = (bottom, top, color, raise = 0, power = 0) => {
    for (const side of [-1, 1]) {
      const g = grid(
        29,
        Math.max(1, Math.ceil((top - bottom) / 0.032)),
        (u, v, i) => {
          const q = i <= 24 ? i / 24 : 1 + (i - 24) * 0.2
          return skin(q * side, mix(bottom, top, v), raise)
        },
        dir * side < 0,
      )
      put(g, 0, 0, 0, 1, 1, 1, color, power)
    }
  }
  strip(0.48, 0.749, rubber)
  strip(0.749, 1.029, deep)
  strip(1.029, 1.372, 0xb4c3c6)
  strip(1.372, 1.71, teal)
  strip(1.71, 1.829, 0xdae5db)
  strip(1.829, 3.165, ink)
  strip(3.165, 3.295, teal)
  strip(3.295, 3.61, 0xadc2cb)
  strip(3.61, 3.68, grey)
  strip(1.385, 1.439, copper, 0.008, 0.84)
  strip(1.446, 1.48, brass, 0.009, 0.95)
  strip(1.77, 1.8, white, 0.008, 0.54)
  strip(3.187, 3.222, ice, 0.006, 0.66)
  strip(3.396, 3.43, silver, 0.006)
  patch(-0.894, 0.894, 1.91, 3.105, 0.018, 0x0b223c)
  patch(-0.843, 0.843, 2.051, 2.833, 0.031, 0x193953)
  patch(-0.41, -0.237, 2.059, 2.826, 0.046, 0x386080, 0, undefined, 0.267)
  patch(-0.185, -0.148, 2.059, 2.826, 0.046, 0x5b83a0, 0, undefined, 0.267)
  patch(0.426, 0.506, 2.059, 2.826, 0.046, 0x547da1, 0, undefined, 0.187)
  patch(-0.335, 0.335, 2.855, 3.137, 0.052, 0xffffff, 1.52, 'route')
  patch(-0.119, 0.119, 1.431, 1.727, 0.021, 0xffffff, 1.14, 'crest')
  patch(-0.009, 0.009, 1.858, 2.857, 0.058, black)
  patch(-0.34, 0.34, 0.737, 1.076, 0.035, black)
  for (let i = 0; i < 5; i++) patch(-0.309, 0.309, 0.774 + i * 0.06, 0.794 + i * 0.06, 0.056, grey)
  for (const side of [-1, 1]) {
    const at = (q, h, l = 0.072) => skin(side * q, h, l)
    const stripe = (a, b, y, w, d, c, lit = 0, s = 0) =>
      patch(a * side, b * side, y, y + w, d, c, lit, undefined, s * side)
    stripe(0.275, 0.865, 1.432, 0.302, 0.023, black, 0, 0.078)
    stripe(0.319, 0.786, 1.535, 0.103, 0.038, dir > 0 ? signal : ice, 3.61, 0.045)
    stripe(0.363, 0.677, 1.594, 0.029, 0.054, dir > 0 ? 0xffc7ae : 0xfffce7, 3.11, 0.009)
    stripe(0.813, 0.881, 1.562, 0.119, 0.04, copper, 2.3, 0.025)
    stripe(0.353, 0.728, 1.488, 0.019, 0.055, dir > 0 ? signal : ice, 2.2, 0.01)
    stripe(0.781, 0.854, 1.963, 1.107, 0.046, rubber)
    stripe(0.866, 0.896, 1.905, 1.247, 0.051, silver)
    stripe(0.906, 1.047, 2.063, 0.812, 0.04, 0x3d7288)
    stripe(0.914, 1.018, 2.184, 0.649, 0.044, 0x1e4357)
    stripe(0.33, 0.73, 1.102, 0.108, 0.011, grey, 0, 0.129)
    stripe(0.341, 0.715, 1.124, 0.057, 0.015, deep, 0, 0.084)
    wire([at(0.104, 1.951), at(0.188, 2.068), at(0.431, 2.149)], 0.037, black)
    wire([at(0.244, 2.076), at(0.411, 2.157), at(0.625, 2.294)], 0.031, rubber)
    beam(at(0.145, 1.936), at(0.186, 2.067), 0.012, silver)
    wire([at(0.053, 1.066), at(0.289, 1.079), at(0.427, 1.191), at(0.574, 1.29)], 0.019, deep)
    wire([at(0.223, 0.745), at(0.257, 0.675), at(0.257, 0.625)], 0.052, grey)
  }
}

const windowSizes = new Map()
function panel(k, x, y, z, w, h, r, d, color, lit = 0) {
  const key = [w, h, r].join(',')
  if (!windowSizes.has(key)) windowSizes.set(key, rounded(w, h, r))
  k.put(windowSizes.get(key), x, y, z, 1, 1, d, color, lit)
}

function coach(k, dir) {
  const x = (s) => (dir === 1 ? -40 + s : -s)
  const { box, sign, beam, drum, oval, rim, wire } = k
  const number = dir > 0 ? 1 : 0
  for (const side of [-1, 1]) {
    const plate = (s, y, z, w, h, r, d, c, p) => panel(k, x(s), y, side * z, w, h, r, d, c, p)
    const print = (slot, s, y, z, w, h, power = 1) =>
      sign(slot, x(s), y, side * z, w, h, power, 0, side < 0 ? PI : 0)
    function window(s, w, index) {
      plate(s, 2.418, 1.435, w + 0.104, 1.157, 0.138, 0.036, 0x3e6074)
      plate(s, 2.418, 1.461, w + 0.08, 1.114, 0.124, 0.037, black)
      plate(s, 2.418, 1.478, w, 1.032, 0.112, 0.021, 0x43708a)
      print('view' + ((index + number * 5) % 12), s, 2.428, 1.491, w - 0.082, 0.913, 1.17)
      box(x(s), 2.908, side * 1.496, w - 0.164, 0.033, 0.016, 0xb1e7eb, 0.765)
      box(x(s), 1.935, side * 1.496, w - 0.166, 0.042, 0.025, deep)
      box(x(s - 0.159), 2.391, side * 1.509, 0.035, 0.992, 0.033, rubber)
    }
    for (const [j, s] of [5.88, 7.686, 11.285, 13.109, 16.791, 18.566].entries()) window(s, 1.616, j)
    for (const [index, s] of [4.093, 9.49, 14.956].entries()) {
      plate(s, 2.02, 1.438, 1.679, 2.459, 0.137, 0.074, black)
      plate(s, 2.021, 1.478, 1.591, 2.366, 0.121, 0.031, 0x8998a4)
      plate(s, 2.024, 1.497, 1.502, 2.298, 0.081, 0.022, teal)
      for (const m of [-1, 1]) {
        const a = s + m * 0.365
        plate(a, 2.372, 1.514, 0.631, 1.112, 0.106, 0.027, black)
        plate(a, 2.371, 1.535, 0.547, 1.019, 0.09, 0.024, 0x586977)
        print('view' + (index * 2 + (m + 1) / 2 + 6), a, 2.374, 1.55, 0.486, 0.944, 1.01)
        box(x(a), 1.366, side * 1.517, 0.709, 0.441, 0.018, 0x174865)
        box(x(a), 1.413, side * 1.532, 0.709, 0.062, 0.022, copper, 0.84)
        box(x(a), 1.594, side * 1.54, 0.706, 0.029, 0.017, white)
        box(x(a), 1.228, side * 1.536, 0.116, 0.089, 0.012, nickelColor)
      }
      box(x(s), 2.002, side * 1.561, 0.064, 2.261, 0.041, black)
      box(x(s), 0.847, side * 1.491, 1.654, 0.111, 0.217, grey)
      box(x(s), 0.907, side * 1.558, 1.648, 0.026, 0.088, brass, 0.94)
      plate(s, 3.045, 1.542, 0.558, 0.108, 0.048, 0.047, black)
      for (const m of [-1, 1])
        box(x(s + m * 0.095), 3.045, side * 1.576, 0.136, 0.051, 0.021, 0x73f3d1, 1.71)
      drum(x(s + 0.675), 1.711, side * 1.541, 0.074, 0.046, 0.074, brass, 1.64, PI / 2)
      for (let j = 0; j < 3; j++)
        box(x(s - 0.432), 1.069 + j * 0.064, side * 1.531, 0.41, 0.021, 0.014, grey)
    }
    print('route', 6.53, 1.565, 1.454, 1.392, 0.292, 1.23)
    print('coach' + number, 12.12, 1.574, 1.45, 1.177, 0.32, 0.86)
    for (let n = 0; n < 21; n++) {
      const a = 3.43 + n * 0.791
      box(x(a), 1.202, 1.402 * side, 0.021, 0.272, 0.026, grey)
      box(x(a), 3.351, 1.332 * side, 0.028, 0.197, 0.042, grey, 0, -side * 0.428)
    }
    for (const a of [3.202, 8.49, 14.0, 19.438]) box(x(a), 2.422, side * 1.439, 0.016, 1.31, 0.017, grey)
    for (const a of [3.722, 16.126]) {
      box(x(a), 0.477, side * 1.029, 2.947, 0.314, 0.29, black)
      for (const u of [-1, 1]) {
        const b = a + u * 0.961
        drum(x(b), 0.39, side * 0.704, 0.782, 0.176, 0.782, rubber, 0, PI / 2)
        drum(x(b), 0.39, side * 0.879, 0.65, 0.214, 0.65, grey, 0, PI / 2)
        drum(x(b), 0.39, side * 1.067, 0.297, 0.178, 0.297, black, 0, PI / 2)
        rim(x(b), 0.39, side * 1.16, 0.233, 0.233, 0.447, silver)
        drum(x(b), 0.39, side * 1.18, 0.164, 0.094, 0.164, grey, 0, PI / 2)
        beam([x(b), 0.419, side * 1.191], [x(a + u * 0.478), 0.684, side * 1.156], 0.078, grey)
      }
      for (let n = 0; n < 5; n++) drum(x(a), 0.37 + n * 0.057, side * 1.01, 0.398, 0.032, 0.398, grey)
      wire(
        [
          [x(a - 0.93), 0.562, side * 1.15],
          [x(a - 0.234), 0.302, side * 1.211],
          [x(a + 0.811), 0.516, side * 1.16],
        ],
        0.038,
        deep,
      )
    }
    for (const a of [7.187, 9.482, 11.789, 13.5]) {
      box(x(a), 0.479, side * 0.701, 1.42, 0.41, 0.584, grey)
      for (let n = 0; n < 10; n++)
        box(x(a - 0.61 + n * 0.133), 0.44, side * 1.003, 0.063, 0.243, 0.041, black)
    }
  }
  box(x(10.465), 0.535, 0, 18.498, 0.108, 1.81, black)
  box(x(19.716), 2.117, 0, 0.047, 2.693, 2.482, grey)
  box(x(19.717), 3.466, 0, 0.045, 0.335, 2.019, grey)
  box(x(19.718), 2.092, 0, 0.049, 2.337, 1.711, rubber)
}

const nickelColor = 0x899eae
const ac = rounded(3.374, 1.636, 0.235)
function roof(k, dir) {
  const x = (s) => (dir === 1 ? -40 + s : -s)
  const { box, put, rim, beam, drum, wire } = k
  for (let n = 0; n < 21; n++) {
    const a = 3.739 + 0.783 * n
    for (const s of [-1, 1]) {
      beam([x(a), 3.687, 0], [x(a), 3.64, s * 0.689], 0.019, rubber, 0, true)
      beam([x(a), 3.64, s * 0.689], [x(a), 3.575, s * 0.986], 0.018, grey, 0, true)
    }
  }
  for (const side of [-1, 1]) {
    for (const [j, z] of [0.789, 0.884, 1.04, 1.12].entries())
      box(x(11.615), 3.612 - 0.035 * j, side * z, 15.954, 0.046, 0.058, j % 2 ? white : grey)
    for (let j = 0; j < 12; j++)
      box(x(4.004 + j * 1.385), 3.614, side * 0.853, 0.079, 0.068, 0.295, grey, 0, side * 0.218)
  }
  for (const a of [6.397, 15.534]) {
    const u = x(a)
    put(ac, u, 3.744, 0, 1, 1, 0.337, nickelColor, 0, -PI / 2)
    put(ac, u, 3.917, 0, 0.955, 0.929, 0.073, 0x5e768b, 0, -PI / 2)
    for (const side of [-1, 1]) {
      box(u, 3.807, side * 0.821, 2.936, 0.163, 0.017, rubber)
      for (let j = 0; j < 35; j++)
        box(u - 1.422 + j * 0.084, 3.813, side * 0.839, 0.025, 0.134, 0.032, silver, 0, 0, 0.143)
      for (const j of [-1, 1]) {
        box(u + j * 1.373, 3.94, side * 0.494, 0.136, 0.044, 0.388, silver)
        drum(u + j * 1.372, 3.974, side * 0.491, 0.074, 0.023, 0.074, ink)
      }
      const f = u + side * 0.747
      drum(f, 3.962, 0, 1.298, 0.057, 1.298, black)
      for (let i = 0; i < 11; i++) {
        const angle = (2 * PI * i) / 11
        box(f + 0.304 * cos(angle), 3.998, 0.304 * sin(angle), 0.494, 0.025, 0.127, grey, 0, -angle + 0.331)
      }
      for (let j = 1; j < 6; j++)
        rim(f, 4.024, 0, 0.251 * j, 0.251 * j, 0.448, j === 5 ? silver : grey, 0, PI / 2)
      for (let j = 0; j < 4; j++) box(f, 4.046, 0, 1.22, 0.018, 0.023, rubber, 0, (j * PI) / 4)
      drum(f, 4.048, 0, 0.211, 0.058, 0.211, nickelColor)
    }
  }
  const p = x(11.077)
  for (const side of [-1, 1]) {
    box(p, 3.787, side * 0.424, 2.627, 0.096, 0.184, ink)
    wire(
      [
        [x(8.113), 3.701, side * 0.29],
        [x(8.452), 3.768, side * 0.629],
        [x(13.341), 3.778, side * 0.643],
        [x(13.699), 3.682, side * 0.312],
      ],
      0.071,
      grey,
    )
    wire(
      [
        [x(8.108), 3.729, side * 0.193],
        [x(8.537), 3.791, side * 0.543],
        [x(13.306), 3.814, side * 0.554],
        [x(13.784), 3.722, side * 0.218],
      ],
      0.039,
      brass,
    )
    for (const s of [-1, 1]) {
      const a = p + s * 0.91
      for (let j = 0; j < 4; j++) drum(a, 3.86 + j * 0.045, side * 0.42, 0.217, 0.025, 0.217, silver)
      drum(a, 3.967, side * 0.42, 0.108, 0.218, 0.108, black)
    }
    box(p, 4.042, side * 0.417, 2.157, 0.099, 0.092, grey)
  }
  const tip = 4.628
  for (const s of [-1, 1]) {
    beam([p + 0.837, 4.093, s * 0.323], [p - 0.841, 4.324, s * 0.261], 0.082, 0xb85131, true)
    beam([p - 0.843, 4.321, s * 0.263], [p + 0.434, tip - 0.078, s * 0.411], 0.055, brass, true)
    beam([p - 0.746, 4.235, s * 0.239], [p + 0.573, tip - 0.112, s * 0.388], 0.027, silver)
    drum(p - 0.839, 4.318, s * 0.268, 0.144, 0.099, 0.144, grey, 0, PI / 2)
    box(p + 0.438 + s * 0.087, tip - 0.022, 0, 0.053, 0.044, 1.591, black)
    wire(
      [
        [p + 0.451, tip - 0.046, s * 0.615],
        [p + 0.451, tip - 0.051, s * 0.808],
        [p + 0.451, tip - 0.177, s * 0.944],
      ],
      0.05,
      grey,
    )
  }
}

export function express(surfaces, textures) {
  const materials = finishes(surfaces, textures, null, decals(surfaces['Polar visor']), true)
  const group = new T.Group()
  group.name = 'Kiri 07 • Coast liner'
  for (const dir of [1, -1]) {
    const k = kit(materials, dir === 1 ? 'K-02' : 'K-01')
    body(k, dir)
    coach(k, dir)
    roof(k, dir)
    group.add(k.finish())
  }
  const joint = kit(materials, 'Gangway')
  const gasket = rounded(2.505, 2.803, 0.236)
  for (let n = 0; n < 11; n++) {
    const f = n % 2 ? 1 : 0.936
    joint.put(gasket, -20 + (n - 5) * 0.053, 2.197, 0, f, f, 0.059, n % 2 ? rubber : black, 0, 0, PI / 2)
  }
  for (const s of [-1, 1]) {
    joint.wire(
      [
        [-20.409, 3.563, s * 0.412],
        [-20, 3.672, s * 0.432],
        [-19.591, 3.576, s * 0.412],
      ],
      0.077,
      black,
    )
    joint.wire(
      [
        [-20.372, 0.787, s * 0.763],
        [-20, 0.239, s * 0.873],
        [-19.627, 0.781, s * 0.768],
      ],
      0.062,
      grey,
    )
  }
  group.add(joint.finish())
  return group
}
