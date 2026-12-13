import { kit, grid, finishes, sheet, silhouette, rounded } from './kit'
import { rng } from './paint'
import { fascia } from './drawing'

const { sin, cos, PI } = Math
const ink = 0x112038,
  shadow = 0x100e26,
  steel = 0x536a83,
  nickel = 0x9daec0,
  bronze = 0x945633,
  gold = 0xffb25f,
  pearl = 0xffe5b3,
  red = 0xed3b29,
  azure = 0x65eeff,
  mint = 0x7afaba,
  rose = 0xff5684
const storefronts = [
  ['月見軒', 'TSUKIMI    •    NOODLES', '#ffd488', '#90182b', 0x692e32],
  ['TIDE   LP', 'RECORDS  &  HI-FI', '#a3ecff', '#113368', 0x3f5fa8],
  ['花時', 'HANA   /   FLOWERS', '#fbe5c7', '#115452', 0x186961],
  ['珈琲店', 'C A F É     L U N E', '#ffe8bd', '#af403c', 0x7c3027],
  ['07  MOTO', 'CUSTOM    /    SERVICE', '#ffb552', '#252031', 0xc75527],
  ['銀幕', 'CINEMA   O R B I T', '#c72732', '#ffe3a7', 0x9c2138],
  ['南岸書店', 'SOUTH   •   BOOKS', '#b8ffc3', '#07333a', 0x146473],
  ['港の鮨', 'S U S H I    港', '#282445', '#ffddb4', 0x453745],
  ['MERCURY', 'S O D A   •   24 H', '#ff85b4', '#511749', 0x7e356a],
  ['電気商会', 'MINATO ELECTRIC', '#55edff', '#133757', 0x3c7493],
  ['夜行便', 'NIGHT   EXPRESS', '#ffce7a', '#66263a', 0x8c4146],
  ['大洋湯', 'B A T H    H O U S E', '#c6efff', '#2c4d8b', 0x214388],
]
const fonts = '"Hiragino Sans GB","PingFang SC","Noto Sans CJK SC",sans-serif'
function graphics(normal) {
  return sheet(normal, 6, 7, (add) => {
    for (const [i, [name, sub, color, bg]] of storefronts.entries()) {
      add('name' + i, (c) => {
        c.fillStyle = bg
        c.fillRect(0, 0, 512, 256)
        c.fillStyle = c.strokeStyle = color
        c.lineWidth = 4
        if ([0, 5, 6, 7, 10].includes(i)) {
          c.strokeRect(14, 17, 484, 222)
          c.lineWidth = 2
          c.strokeRect(21, 24, 470, 208)
        }
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.font =
          i === 3 || i === 7
            ? 'bold 131px "Hiragino Mincho ProN",serif'
            : (i === 4 || i === 8 ? 'italic ' : '') + '900 124px ' + fonts
        c.fillText(name, 256, 104, 421)
        c.font = 'bold 33px Menlo,monospace'
        c.fillText(sub, 256, 197, 397)
        if (i === 4 || i === 9) for (let k = 0; k < 12; k++) c.fillRect(34 + 38 * k, 31, 29, 5)
      })
      add('blade' + i, (c) => {
        c.fillStyle = bg
        c.fillRect(0, 0, 512, 256)
        c.fillStyle = c.strokeStyle = color
        c.lineWidth = 8
        c.strokeRect(17, 16, 478, 224)
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        const word = [
          ...[
            '拉麵',
            '音盤',
            '花時',
            '珈琲',
            '整備',
            '映畫',
            '本屋',
            '港鮨',
            '汽水',
            '電気',
            '速達',
            '大湯',
          ][i],
        ]
        for (let k = 0; k < 2; k++) {
          c.save()
          c.translate(256, 76 + k * 107)
          c.scale(3.3, 1)
          c.font = '900 94px ' + fonts
          c.fillText(word[k], 0, 0)
          c.restore()
        }
      })
      add('inside' + i, (c) => {
        const rand = rng(113 + 47 * i)
        const light = [1, 6, 9, 11].includes(i) ? '#80d6f2' : i === 8 ? '#ff83ac' : '#ffbe70'
        const gradient = c.createLinearGradient(0, 0, 0, 256)
        gradient.addColorStop(0, bg)
        gradient.addColorStop(0.29, light)
        gradient.addColorStop(1, '#331d39')
        c.fillStyle = gradient
        c.fillRect(0, 0, 512, 256)
        for (let j = 0; j < 4; j++) {
          const x = 32 + j * 129
          c.fillStyle = '#302036'
          c.fillRect(x, 0, 3, 49)
          c.beginPath()
          c.ellipse(x + 1, 47, 18, 10, 0, PI, 2 * PI)
          c.fill()
          c.fillStyle = '#fff2c5'
          c.fillRect(x - 15, 47, 32, 5)
        }
        for (let k = 0; k < 3; k++) {
          const shelf = 116 + k * 51
          c.fillStyle = '#361c32'
          c.fillRect(0, shelf, 512, 6)
          for (let j = 0; j < 37; j++) {
            const x = j * 14 + rand() * 5
            const h = 11 + rand() * 25
            if (j >= 14 && j <= 21) continue
            c.fillStyle = ['#542e40', '#9b3640', '#283753', '#3f5552', color, '#ffe8bc'][
              Math.floor(rand() * 6)
            ]
            c.fillRect(x, shelf - h, 11, h)
            if ([0, 3, 7, 8].includes(i)) c.fillRect(x + 3, shelf - h - 8, 5, 10)
            c.fillStyle = 'rgba(255,239,200,.55)'
            c.fillRect(x + 1, shelf - h * 0.72, 9, 4)
          }
        }
        c.fillStyle = '#291d36'
        c.fillRect(0, 197, 512, 59)
        c.fillRect(200, 73, 100, 41)
        c.fillStyle = color
        c.font = 'bold 22px ' + fonts
        c.fillText(sub.split('  ')[0].replaceAll(' ', ''), 206, 102, 87)
        for (const x of [2, 94, 338, 380]) {
          c.beginPath()
          c.moveTo(x, 0)
          c.lineTo(x + 30, 0)
          c.lineTo(x + 132, 256)
          c.lineTo(x + 102, 256)
          c.fillStyle = '#dbedff2a'
          c.fill()
        }
      })
    }
    for (const [i, letter] of ['月', '見', '軒', '鮨', 'ゆ', '酒'].entries()) {
      add('banner' + i, (c) => {
        c.fillStyle = i < 3 ? '#852540' : '#1d4066'
        c.fillRect(0, 0, 512, 256)
        c.fillStyle = c.strokeStyle = '#ffe6be'
        c.lineWidth = 6
        c.beginPath()
        c.ellipse(256, 126, 169, 92, 0, 0, 2 * PI)
        c.stroke()
        c.scale(1.9, 1)
        c.font = 'bold 141px ' + fonts
        c.textAlign = 'center'
        c.fillText(letter, 134, 176)
      })
    }
  })
}

const tile = fascia(
  [
    [0, 0.29],
    [0.28, 0.16],
    [0.69, 0.047],
    [1.02, 0.03],
    [1.02, -0.038],
    [0.68, -0.029],
    [0.28, 0.089],
    [0, 0.22],
  ],
  0.003,
)
const fringe = silhouette([
  [-0.5, 0],
  [0.5, 0],
  [0.5, -0.53],
  [0.44, -0.76],
  [0.28, -0.932],
  [0, -1],
  [-0.28, -0.932],
  [-0.44, -0.76],
  [-0.5, -0.53],
])
const airCase = rounded(0.884, 0.542, 0.047)

function house(i, width, materials) {
  const [title, , , , face] = storefronts[i]
  const half = width * 0.5
  const rand = rng(630 + i * 371)
  const { box, drum, oval, rim, beam, wire, sign, put, finish } = kit(materials, title)
  const side = i % 2 ? 1 : -1
  const top = [4.85, 5.49, 3.76, 5.16, 4.31, 5.45, 4.76, 3.89, 5.57, 6.33, 4.45, 5.72][i]
  const wall = [
    0x81453e, 0x253f61, 0x42736f, 0x94554a, 0x495375, 0x753944, 0x33777a, 0x434060, 0x57345b, 0x3b6481,
    0x765156, 0x31526e,
  ][i]
  const light = [gold, azure, mint, pearl, gold, rose, mint, pearl, rose, azure, gold, azure][i]
  const frame = [0, 3, 6, 7, 10].includes(i) ? 0x4c2630 : ink
  const roof = [0, 3, 5, 6, 7, 10].includes(i)
  box(0, top * 0.5 - 0.69, -1.51, width - 0.025, top + 1.38, 3, wall, 'base')
  box(0, top, -1.52, width, 0.146, 3.2, nickel, 'base')
  box(0, top - 0.132, 0.038, width, 0.074, 0.154, ink)
  for (const s of [-1, 1]) {
    box(s * (half - 0.047), top + 0.134, -1.467, 0.086, 0.18, 3.153, steel)
    box(0, top + 0.134, -1.51 + s * 1.529, width, 0.18, 0.083, steel)
  }
  if (top > 5.27) {
    const h = top - 0.729
    const bays = i === 9 ? 2 : 3
    const w = (width - 0.67) / bays
    box(0, h, 0.064, width - 0.426, 0.939, 0.157, ink)
    for (let n = 0; n < bays; n++) {
      const x = w * (n + 0.5 - bays * 0.5)
      box(
        x,
        h,
        0.164,
        w - 0.075,
        0.769,
        0.041,
        n === i % bays ? light : 0x344c73,
        n === i % bays ? 0.394 : 0.42,
      )
      box(x, h + 0.156, 0.195, w - 0.043, 0.034, 0.042, frame)
      box(x + 0.17, h - 0.145, 0.195, 0.023, 0.502, 0.041, steel)
    }
    box(0, h - 0.495, 0.194, width - 0.29, 0.061, 0.271, steel)
  }
  if (i % 3 === 0) {
    const x = side * width * 0.176
    drum(x, top + 0.513, -1.878, 1.081, 0.743, 1.081, 0x496271)
    for (const k of [0.185, 0.428, 0.777, 0.913]) drum(x, top + k, -1.878, 1.127, 0.061, 1.127, nickel)
    drum(x, top + 0.956, -1.878, 0.467, 0.103, 0.467, steel)
    wire(
      [
        [x, top + 0.983, -1.878],
        [x + 0.561, top + 0.942, -1.878],
        [x + 0.732, top + 0.337, -1.878],
        [x + 0.75, top + 0.193, -0.358],
      ],
      0.071,
      bronze,
    )
  } else if (i % 3 === 1) {
    for (const side of [-1, 1]) {
      const x = side * width * 0.194
      box(x, top + 0.254, -1.45, width * 0.328, 0.329, 1.47, ink)
      box(x, top + 0.416, -1.45, width * 0.351, 0.041, 1.486, steel)
      for (let n = 0; n < 8; n++) box(x, top + 0.452, -2.036 + n * 0.169, width * 0.296, 0.049, 0.084, ink)
    }
  } else {
    for (let n = 0; n < 3; n++) {
      const x = (n - 1) * width * 0.218
      const h = [0.473, 0.699, 0.452][n]
      drum(x, top + h / 2, -1.773, 0.384, h, 0.384, steel)
      for (let j = 0; j < 4; j++) drum(x, top + h + j * 0.064, -1.773, 0.524, 0.036, 0.524, nickel)
      drum(x, top + h + 0.232, -1.773, 0.586, 0.093, 0.586, ink)
    }
    box(0, top + 0.163, -1.751, width * 0.679, 0.197, 0.793, frame)
  }
  const upper = roof ? 3.32 : 3.11
  box(0, upper, 0.037, width - 0.35, 1.09, 0.15, frame)
  const panes = Math.floor(width * 1.83)
  const span = (width - 0.442) / panes
  for (let j = 0; j < panes; j++) {
    const x = -half + 0.221 + span * (j + 0.5)
    const on = rand() > 0.36
    box(
      x,
      upper,
      0.124,
      span - 0.056,
      0.986,
      0.02,
      on ? (rand() > 0.25 ? light : pearl) : 0x26507b,
      on ? 0.144 + rand() * 0.23 : 0.33,
    )
    if (on) {
      const drop = 0.16 + rand() * 0.424
      box(x, upper + 0.51 - drop / 2, 0.15, span - 0.069, drop, 0.029, steel)
      box(x, upper + 0.516 - drop, 0.167, span - 0.073, 0.038, 0.04, ink)
    }
  }
  for (const y of [upper - 0.55, upper + 0.55]) box(0, y, 0.165, width - 0.29, 0.074, 0.153, steel)
  if ([0, 3, 7, 8, 11].includes(i)) {
    box(0, upper - 0.61, 0.237, width - 0.18, 0.133, 0.591, ink)
    for (let n = 0; n < 18; n++)
      box((n / 17 - 0.5) * (width - 0.24), upper - 0.25, 0.518, 0.019, 0.72, 0.028, nickel)
    for (const y of [upper + 0.087, upper - 0.362]) box(0, y, 0.525, width - 0.16, 0.04, 0.048, steel)
  }
  if (i % 3 !== 0) {
    const x = (half - 0.726) * side
    put(airCase, x, upper - 0.137, 0.311, 1, 1, 0.363, 0x98a8af)
    drum(x - 0.116, upper - 0.14, 0.503, 0.458, 0.034, 0.458, ink, 0, PI / 2)
    for (let n = 1; n <= 4; n++) rim(x - 0.116, upper - 0.14, 0.53, 0.104 * n, 0.104 * n, 0.29, steel)
    for (let n = -2; n <= 2; n++)
      box(x - 0.116, upper - 0.14, 0.534, 0.409, 0.014, 0.016, nickel, 0, 0, 0, (n * PI) / 5)
    for (let n = 0; n < 9; n++) box(x + 0.27, upper - 0.319 + 0.043 * n, 0.511, 0.187, 0.019, 0.021, ink)
    wire(
      [
        [x + side * 0.39, upper - 0.24, 0.38],
        [x + side * 0.58, upper - 0.39, 0.32],
        [x + side * 0.6, upper + 0.13, 0.17],
        [x + side * 0.59, upper + 0.72, 0.12],
      ],
      0.043,
      steel,
    )
  }
  for (const s of [-1, 1]) {
    const x = s * (half - 0.139)
    box(x, 0.58, 0.147, 0.21, 3.25, 0.24, frame)
    box(x, 0.475, 0.269, 0.054, 2.859, 0.049, face)
  }
  const down = -side * (half - 0.078)
  drum(down, top * 0.5 - 0.5, 0.323, 0.084, top + 0.85, 0.084, i % 2 ? steel : bronze)
  for (let k = 0; k < 4; k++) drum(down, 0.024 + k * 1.22, 0.323, 0.112, 0.067, 0.112, nickel)
  box(0, 0.374, 0.043, width - 0.36, 2.45, 0.132, frame)
  sign('inside' + i, 0, 0.324, 0.116, width - 0.565, 2.197, 0.75)
  const count = i === 0 || i === 7 ? 8 : i === 3 ? 5 : 4
  for (let j = 0; j <= count; j++) {
    const x = (j / count - 0.5) * (width - 0.481)
    box(x, 0.332, 0.181, 0.056, 2.206, 0.127, frame)
    if (j === 1 || j === count - 1) box(x + 0.074, 0.144, 0.276, 0.028, 0.58, 0.044, nickel)
  }
  for (const y of [-0.128, 1.145, 1.47]) box(0, y, 0.183, width - 0.359, 0.065, 0.135, frame)
  box(0, 1.41, 0.263, width - 0.517, 0.033, 0.053, light, 1.41)
  if (roof) box(0, 1.91, 0.175, width - 0.26, 0.81, 0.31, wall, 'base')
  function plaque(x, y, z, w, h, power = 1) {
    box(x, y, z - 0.092, w + 0.109, h + 0.099, 0.164, ink)
    box(x, y, z - 0.048, w + 0.057, h + 0.05, 0.09, bronze)
    sign('name' + i, x, y, z + 0.005, w, h, power)
  }
  function blade(s, y = 1.928, h = 1.5, w = 0.53) {
    const x = s * (half - 0.393)
    for (const k of [-1, 1]) box(x, y + k * h * 0.405, 0.63, 0.074, 0.076, 0.985, steel)
    box(x, y, 1.032, w + 0.092, h + 0.082, 0.18, ink)
    box(x, y, 1.13, w + 0.047, h + 0.048, 0.023, light, 0.61)
    sign('blade' + i, x, y, 1.146, w, h, 1.54)
  }
  function planter(x, y, z, f) {
    box(x, y, z, 0.72 * f, 0.27 * f, 0.348 * f, 0x694438)
    box(x, y + 0.119 * f, z, 0.778 * f, 0.067 * f, 0.381 * f, bronze)
    for (let n = 0; n < 29; n++) {
      const a = x + (rand() - 0.5) * f * 0.746,
        b = y + (0.12 + rand() * 0.26) * f,
        c = z + (rand() - 0.5) * 0.311 * f
      oval(
        a,
        b,
        c,
        0.119 * f,
        0.336 * f,
        0.128 * f,
        [0x207060, 0x3ca271, 0x75bc79, 0x11444b][n % 4],
        0,
        rand() - 0.5,
        0,
        rand() * 2 - 1,
      )
      if (n % 3 === 0)
        oval(a, b + 0.136 * f, c, 0.106 * f, 0.086 * f, 0.096 * f, n % 2 ? rose : pearl, 0.73)
    }
  }
  function lantern(x, y, z, c) {
    drum(x, y + 0.409, z, 0.025, 0.376, 0.025, ink)
    oval(x, y, z, 0.367, 0.529, 0.367, c, 1.34)
    for (const s of [-1, 1]) drum(x, y + s * 0.244, z, 0.195, 0.071, 0.195, shadow)
    for (let k = -4; k <= 4; k++) {
      const r = Math.sqrt(1 - (k * 0.197) ** 2) * 0.375
      drum(x, y + k * 0.052, z, r, 0.011, r, 0x963f34, 0.237)
    }
    oval(x - 0.059, y + 0.047, z + 0.171, 0.052, 0.177, 0.029, pearl, 1.44)
  }
  if (i === 0 || i === 7) {
    const clay = i === 0 ? 0x435d74 : 0x713f43
    const n = Math.round(width / 0.185)
    put(tile, 0, 1.749, 0.119, width - 0.072, 1, 1, clay)
    for (let j = 0; j < n; j++) {
      const x = (j / (n - 1) - 0.5) * (width - 0.159)
      for (let a = 0; a < 3; a++) {
        const y = [2.061, 1.952, 1.846, 1.824],
          z = [0.12, 0.381, 0.811, 1.178]
        beam([x, y[a], z[a]], [x, y[a + 1], z[a + 1]], 0.102, a === 1 ? steel : clay)
      }
      drum(x, 1.819, 1.192, 0.111, 0.043, 0.111, nickel, 0, PI / 2)
      drum(x, 1.819, 1.222, 0.063, 0.024, 0.063, ink, 0, PI / 2)
    }
    box(0, 1.692, 1.074, width - 0.062, 0.129, 0.165, 0x7e3429)
    beam([-half, 1.572, 0.797], [half, 1.572, 0.797], 0.047, bronze)
    const sw = (width - 1.47) / 3
    for (let j = 0; j < 3; j++) {
      const x = (j - 1) * sw
      const cloth = grid(12, 5, (u, v) => [
        (u - 0.5) * (sw - 0.03),
        v * 0.68,
        0.059 * sin(u * 3 * PI + j) + 0.086 * (1 - v) ** 2,
      ])
      put(cloth, x, 0.914, 0.794, 1, 1, 1, 0xffffff, 1.06, 0, 0, 0, 'banner' + (i === 0 ? j : 3 + j))
    }
    for (const s of [-1, 1]) lantern(s * (half - 0.424), 1.279, 1.027, i === 0 ? red : gold)
    plaque(0, 2.298, 0.42, width * 0.59, 0.509, 1.14)
    blade(i === 0 ? 1 : -1, 2.31, 1.446, 0.422)
  } else if (i === 2) {
    const slope = 0.268
    for (let j = 0; j <= 5; j++) {
      const x = (j / 5 - 0.5) * (width - 0.17)
      if (j < 5) {
        const b = x + (width - 0.17) * 0.1
        box(b, 1.794, 0.706, (width - 0.17) * 0.195, 0.038, 1.34, j % 2 ? 0x367884 : 0x599eab, 0, slope)
        box(b, 1.841, 0.593, 0.078, 0.016, 1.064, 0x95f5ff, 0.58, slope)
      }
      beam([x, 1.981, 0.094], [x, 1.631, 1.362], 0.064, ink, 0, true)
      if (j % 2 === 0 || j === 5)
        wire(
          [
            [x, 1.081, 0.237],
            [x, 1.414, 0.441],
            [x, 1.559, 0.913],
            [x, 1.658, 1.308],
          ],
          0.038,
          nickel,
        )
    }
    box(0, 1.607, 1.35, width - 0.115, 0.074, 0.098, ink)
    box(0, 1.583, 1.411, width - 0.286, 0.039, 0.036, mint, 1.07)
    plaque(-0.237, 2.219, 0.42, 2.16, 0.561)
    for (let n = 0; n < 4; n++) planter((n - 1.5) * 0.807, n % 2 ? 0.515 : 0.31, 0.667, 0.96)
    planter(1.124, 2.03, 0.38, 1.14)
    for (let k = 0; k < 7; k++) {
      const x = 1.036 + rand() * 0.435
      for (let j = 0; j < 7 + k; j++)
        oval(
          x + 0.054 * sin(j),
          2.106 - j * 0.054,
          0.655 + j * 0.032,
          0.13,
          0.081,
          0.109,
          j % 3 ? 0x159269 : 0x70c66c,
          0,
          0,
          0,
          j % 2 ? 0.7 : -0.7,
        )
    }
  } else if (i === 3) {
    const n = 13
    const w = (width - 0.17) / n
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5 - n * 0.5) * w,
        c = j % 2 ? 0xedad76 : 0xae3030
      const stripe = grid(5, 12, (u, v) => [
        (u - 0.5) * w,
        1.415 + 0.636 * (1 - cos(v * PI * 0.5)) + 0.024 * sin(u * PI),
        1.241 - 1.124 * sin(v * PI * 0.5),
      ])
      put(stripe, x, 0, 0, 1, 1, 1, c)
      put(fringe, x, 1.42, 1.243, w - 0.006, 0.188, 0.036, c)
      beam([x - w * 0.5, 1.425, 1.249], [x + w * 0.5, 1.425, 1.249], 0.018, pearl)
    }
    for (const s of [-1, 1]) {
      const x = s * (half - 0.16)
      beam([x, 0.872, 0.19], [x, 1.412, 1.199], 0.046, steel)
      planter(x * 0.74, 0.354, 0.635, 1.15)
    }
    plaque(0, 2.302, 0.441, 2.13, 0.459)
    blade(-1, 1.981, 1.17, 0.427)
  } else if (i === 4 || i === 9) {
    const left = i === 4 ? -1 : 1
    const w = width * 0.56,
      x = left * width * 0.146
    box(x, 0.51, 0.235, w, 2.251, 0.273, ink)
    for (let n = 0; n < 23; n++)
      box(x, 1.788 - n * 0.066, 0.396, w - 0.117, 0.052, 0.075, n % 3 ? 0x576c7c : 0x728298, 0, 0.13)
    for (let n = 0; n < 12; n++)
      box(
        x + ((n - 5.5) * w) / 13,
        0.289,
        0.445,
        w * 0.042,
        0.135,
        0.066,
        n % 2 ? gold : shadow,
        0,
        0,
        0,
        -0.52,
      )
    plaque(x, 2.001, 0.536, w - 0.031, 0.6, 1.24)
    for (let n = 0; n < 4; n++) {
      const a = -left * (half - 0.368 - n * 0.1)
      wire(
        [
          [a, 0.11, 0.476],
          [a, 1.333, 0.452],
          [a - left * 0.032, 1.692, 0.422],
          [a + left * 0.211, 1.821 + 0.103 * n, 0.39],
          [x + left * 0.21, 1.837 + n * 0.103, 0.257],
        ],
        0.066,
        n % 2 ? steel : bronze,
      )
    }
    if (i === 9) blade(1, 1.909, 1.723, 0.481)
    else {
      const x = half - 0.704
      for (let j = 0; j < 4; j++) {
        drum(x, 0.213 * j + 0.15, 0.778, 0.785, 0.206, 0.785, shadow)
        drum(x, 0.213 * j + 0.111, 0.778, 0.794, 0.019, 0.794, steel)
      }
      rim(x, 1.366, 0.671, 0.79, 0.79, 0.829, gold, 1.612)
      for (let j = 0; j < 7; j++) box(x, 1.366, 0.673, 0.634, 0.026, 0.025, nickel, 0, 0, 0, (PI * j) / 7)
      drum(x, 1.366, 0.685, 0.205, 0.106, 0.205, red, 1.22, PI / 2)
    }
  } else if (i === 5) {
    for (let k = 0; k < 3; k++) {
      const d = 1.391 - k * 0.105
      put(
        rounded(width - 0.073 - k * 0.097, d, 0.248),
        0,
        1.558 + k * 0.381,
        0.183 + d / 2,
        1,
        1,
        0.128,
        k === 1 ? bronze : face,
        0,
        -PI / 2,
      )
      box(0, 1.562 + k * 0.381, d + 0.173, width - 0.512, 0.045, 0.041, pearl, 1.674)
    }
    plaque(0, 1.939, 1.441, width - 0.81, 0.557, 1.062)
    for (const s of [-1, 1])
      for (let j = 0; j < 8; j++)
        oval(s * (half - 0.281), 1.624 + j * 0.091, 1.402, 0.079, 0.081, 0.07, gold, 2.19)
    for (let j = 0; j < 19; j++)
      oval(((j - 9) * (width - 0.804)) / 18, 1.462, 1.373, 0.064, 0.078, 0.067, pearl, 1.828)
    for (const s of [-1, 1]) {
      box(s * (half - 0.412), 0.424, 0.445, 0.444, 2.067, 0.663, 0x94323f)
      for (let n = -1; n <= 1; n++)
        box(s * (half - 0.412) + n * 0.101, 0.486, 0.79, 0.044, 1.816, 0.054, gold, 1.43)
    }
    blade(1, 2.946, 1.305, 0.439)
  } else if (i === 6 || i === 10) {
    const rot = i === 6 ? 0.314 : 0.087
    for (let n = 0; n < 29; n++) {
      const x = (n / 28 - 0.5) * (width - 0.146)
      box(x, 1.74, 0.717, (width - 0.115) / 28, 0.048, 1.25, n % 2 ? face : wall, 0, rot)
      box(x, 1.775, 0.715, 0.018, 0.045, 1.258, steel, 0, rot)
    }
    const y = 1.75 - sin(rot) * 0.623
    box(0, y, 1.308, width, 0.143, 0.103, ink)
    box(0, y - 0.036, 1.37, width - 0.213, 0.044, 0.041, light, 1.31)
    plaque(0.19, 2.206, 0.51, width * 0.68, 0.563)
    for (let n = 0; n < 3; n++) {
      const x = (n - 1) * (width - 0.473) * 0.5
      beam([x, 2.508, 0.152], [x, y + 0.039, 1.279], 0.029, nickel)
    }
    if (i === 6) blade(-1, 1.788, 1.275, 0.47)
    else
      for (let n = 0; n < 4; n++) {
        const x = -half + 0.528 + n * 0.463
        box(x, 0.391, 0.621, 0.442, 1.274, 0.491, 0x7b3437)
        for (let k = 0; k < 5; k++) {
          box(x, k * 0.221 - 0.064, 0.883, 0.409, 0.203, 0.031, n === 2 && k === 3 ? gold : face)
          box(x + 0.085, k * 0.221 - 0.046, 0.914, 0.127, 0.036, 0.019, pearl, 0.74)
        }
      }
  } else {
    plaque(0.122, 1.871, 0.39, width * 0.739, 0.711, 1.32)
    const x = i === 1 ? -half + 0.661 : half - 0.689
    const y = i === 8 ? 1.422 : 1.994
    const z = 0.831
    box(x, y, z * 0.5, 0.112, 0.112, z, nickel)
    drum(x, y, z, 1.121, 0.145, 1.121, shadow, 0, PI / 2)
    for (let j = 0; j < 4; j++)
      rim(
        x,
        y,
        z + 0.089,
        1.063 - j * 0.109,
        1.063 - j * 0.109,
        0.483,
        j === 0 ? light : steel,
        j === 0 ? 1.49 : 0,
      )
    if (i === 1) {
      drum(x, y, z + 0.101, 0.467, 0.087, 0.467, red, 1.22, PI / 2)
      drum(x, y, z + 0.154, 0.083, 0.046, 0.083, pearl, 1.17, PI / 2)
      beam([x + 0.511, y + 0.28, z + 0.166], [x + 0.25, y - 0.172, z + 0.179], 0.058, nickel)
      box(x + 0.25, y - 0.172, z + 0.191, 0.071, 0.115, 0.052, pearl, 1.16)
    } else {
      for (let k = -1; k < 2; k++) {
        const a = x + k * 0.15
        wire(
          [
            [a, y - 0.123, z + 0.134],
            [a + 0.054, y - 0.042, z + 0.134],
            [a - 0.033, y + 0.119, z + 0.134],
            [a + 0.022, y + 0.314, z + 0.134],
          ],
          0.044,
          light,
          1.83,
        )
      }
      wire(
        [
          [x - 0.354, y - 0.136, z + 0.125],
          [x, y - 0.292, z + 0.125],
          [x + 0.354, y - 0.136, z + 0.125],
        ],
        0.055,
        pearl,
        1.83,
      )
    }
    if (i === 11) blade(-1, 1.972, 1.796, 0.398)
    if (i === 8)
      for (let k = 0; k < 6; k++)
        box(
          -half + 0.276 + k * 0.134,
          1.175,
          0.405,
          0.051,
          2.91 - k * 0.19,
          0.122,
          k % 2 ? rose : azure,
          1.29,
        )
    if (i === 1)
      for (let j = 0; j < 3; j++) {
        box(
          half - 0.556 + j * 0.103,
          1.948,
          0.416,
          0.063,
          1.328 + j * 0.182,
          0.071,
          j % 2 ? azure : steel,
          0.73,
          0,
          0,
          -0.29,
        )
      }
  }
  return finish()
}

const blocks = [
  [1, 2, 0],
  [3, 9, 8],
  [7, 4, 6],
  [11, 5, 10],
  [0, 2, 1],
  [8, 4, 3],
  [6, 10, 7],
  [9, 5, 11],
  [2, 0, 8],
  [1, 6, 4],
  [3, 7, 5],
  [11, 9, 10],
  [0, 8, 2],
  [4, 6, 1],
  [7, 5, 3],
  [10, 11, 9],
]
const widths = [3.98, 4.53, 3.49, 4.23, 4.87, 2.9, 3.79, 3.42, 4.79, 3.18, 4.27, 4.55]
export function market(surfaces, textures, progress) {
  const materials = finishes(surfaces, textures, progress, graphics(surfaces['Polar visor']))
  const houses = widths.map((width, i) => house(i, width, materials))
  return (root, index, zone) => {
    const rand = rng(19139 + index * 9881)
    const sequence = blocks[(index + (zone === 0 ? 0 : 7)) % blocks.length]
    const scale = 11.86 / sequence.reduce((sum, id) => sum + widths[id], 0)
    let edge = -5.93
    for (const id of sequence) {
      const item = houses[id].clone()
      const width = widths[id] * scale
      item.scale.x = scale
      item.position.set(edge + width / 2, 0, -6.055 - rand() * 0.263)
      root.add(item)
      edge += width
    }
  }
}
