import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Canvas, useThree, useFrame } from '@react-three/fiber'
import { Renderer, StandardNodeLibrary, WebGPUBackend } from 'three/webgpu'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import modelUrl from '../model/Rainline-07.glb?url'
import { streetMaterials } from './materials'
import { director } from './director'
import { period, soundtrack } from './sound'
import './style.css'

const args = new URLSearchParams(location.search)
const capture = args.has('capture')
const zones = ['雾港街', '临海铁路', '海底隧道', '霓虹街', '跨海大桥', '立交桥']
const rates = [1, 1.5, 0.5, 0.25]
const audio = soundtrack()
const game = {
  sound: 'off',
  levels: [56, 100],
  paused: capture || matchMedia('(prefers-reduced-motion: reduce)').matches,
  rate: 0,
  time: Math.abs(Number(args.get('time')) % period) || 0,
}

function syncSound() {
  if (game.sound === 'on' && !game.paused && !document.hidden) {
    audio.play(game.time, rates[game.rate], game.levels)
  } else audio.stop()
}

function fail(error, message = '场景加载失败，请重新打开。') {
  audio.stop()
  console.error(error)
  document.documentElement.dataset.loaded = 'false'
  const alert = document.getElementById('state')
  alert.hidden = false
  alert.textContent = message
}

const gpuMessage = '雾港环线需要 WebGPU。请在支持 WebGPU 的设备和浏览器中启用硬件加速后重试。'

async function prepareRenderer() {
  if (!navigator.gpu) throw new Error('WebGPU unavailable')
  const adapter = await navigator.gpu.requestAdapter({
    powerPreference: 'high-performance',
    featureLevel: 'core',
  })
  if (!adapter) throw new Error('No WebGPU adapter')
  const device = await adapter.requestDevice()
  return async ({ canvas }) => {
    try {
      const options = { canvas, device, alpha: false, antialias: false }
      const gl = new Renderer(new WebGPUBackend(options), options)
      gl.library = new StandardNodeLibrary()
      gl.onDeviceLost = (info) => fail(info, 'WebGPU 设备连接已中断，请重新打开场景。')
      await gl.init()
      document.documentElement.dataset.backend = 'WebGPU'
      return gl
    } catch (error) {
      fail(error, gpuMessage)
      throw error
    }
  }
}

function Stage({ model, zoneRef, textures }) {
  const { gl, scene, camera } = useThree()
  const ref = useRef(null)
  useLayoutEffect(() => {
    const engine = director(gl, scene, camera, model, textures)
    const run = (time, shot = 0) => {
      const zone = engine.draw(time, shot)
      if (zoneRef.current && zoneRef.current.textContent !== zones[zone])
        zoneRef.current.textContent = zones[zone]
    }
    ref.current = { run, state: '', ready: false }
    if (capture)
      window.rainline = (time, shot) => {
        game.time = time
        run(time, shot)
      }
    return () => engine.dispose()
  }, [gl, scene, camera, model, textures])
  useFrame(({ size }, delta) => {
    const m = ref.current
    if (!m || (document.hidden && !capture)) return
    const key = size.width + 'x' + size.height
    const dt = Math.min(0.065, delta)
    if (m.ready && game.paused && m.state === key) return
    if (!game.paused && m.ready)
      game.time = audio.position() ?? (game.time + dt * rates[game.rate]) % period
    try {
      m.run(game.time)
      m.state = key
      if (!m.ready) {
        m.ready = true
        document.documentElement.dataset.loaded = 'true'
        document.getElementById('state').hidden = true
      }
    } catch (e) {
      ref.current = null
      fail(e)
    }
  }, 1)
  return null
}

const paths = {
  pause: 'M7 5h3v14H7z M14 5h3v14h-3z',
  play: 'M6 4v16l13-8z',
  expand: 'M9 4H4v5 M15 4h5v5 M4 15v5h5 M15 20h5v-5',
  collapse: 'M4 9h5V4 M20 9h-5V4 M4 15h5v5 M20 15h-5v5',
  on: 'M11 4 6 9H3v6h3l5 5z M15 8a6 6 0 0 1 0 8 M18 5a10 10 0 0 1 0 14',
  off: 'M11 4 6 9H3v6h3l5 5z M16 10l5 5m0-5-5 5',
  loading: 'M21 12A9 9 0 1 1 12 3',
  error: 'M11 4 6 9H3v6h3l5 5z M18 8v5m0 3v.2',
  mix: 'm7 14 5-5 5 5',
}
function Icon({ name }) {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill={['play', 'pause'].includes(name) ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  )
}

const soundLabels = {
  on: '静音 (M)',
  off: '开启声音 (M)',
  loading: '正在加载声音，点击取消',
  error: '声音加载失败，点击重试',
}

function Mixer({ levels, adjust }) {
  return (
    <div className="mixer" id="mixer" role="group" aria-label="混音">
      {['配乐', '音效'].map((label, i) => (
        <label key={label}>
          {label}
          <input
            type="range"
            min="0"
            max="100"
            aria-label={label + '音量'}
            value={levels[i]}
            style={{ '--level': levels[i] + '%' }}
            onChange={(e) => adjust(i, e.target.valueAsNumber)}
          />
        </label>
      ))}
    </div>
  )
}

function pixelRatio() {
  return Math.max(0.5, Math.min(devicePixelRatio, 1.8, Math.sqrt(2400000 / (innerWidth * innerHeight))))
}

function Viewer({ model, renderer, textures }) {
  const [state, change] = useState({ ...game })
  const [visible, show] = useState(!capture)
  const [full, isFull] = useState(false)
  const [panel, openPanel] = useState(false)
  const pending = useRef(0)
  const zoneRef = useRef()
  const timer = useRef()
  function wake() {
    if (capture) return
    show(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      if (document.activeElement?.matches('.mixer input:focus-visible')) return
      show(false)
      openPanel(false)
    }, 3100)
  }
  async function toggleSound() {
    const request = ++pending.current
    if (game.sound === 'on' || game.sound === 'loading') {
      game.sound = 'off'
    } else {
      game.sound = 'loading'
      change({ ...game })
      wake()
      try {
        await audio.prepare()
        if (request !== pending.current) return
        game.sound = 'on'
      } catch {
        if (request !== pending.current) return
        game.sound = 'error'
      }
    }
    syncSound()
    change({ ...game })
    wake()
  }
  function adjust(index, value) {
    game.levels = game.levels.map((v, i) => (index === i ? value : v))
    audio.level(index, value)
    change({ ...game })
    wake()
  }
  function action(which) {
    openPanel(false)
    if (which === 'sound') return toggleSound()
    if (which === 'play') game.paused = !game.paused
    if (which === 'rate') game.rate = (game.rate + 1) % rates.length
    if (which === 'play' || which === 'rate') syncSound()
    if (which === 'full') {
      if (document.fullscreenElement) document.exitFullscreen()
      else document.documentElement.requestFullscreen?.()
    }
    change({ ...game })
    wake()
  }
  useEffect(() => {
    const key = (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
      if (e.code === 'Escape') openPanel(false)
      const k = { Space: 'play', KeyF: 'full', KeyS: 'rate', KeyM: 'sound' }[e.code]
      if (k) {
        e.preventDefault()
        action(k)
      } else if (e.code === 'KeyH') {
        clearTimeout(timer.current)
        openPanel(false)
        show((v) => !v)
      }
    }
    const sync = () => isFull(!!document.fullscreenElement)
    if (capture) return
    window.addEventListener('keydown', key)
    document.addEventListener('visibilitychange', syncSound)
    document.addEventListener('fullscreenchange', sync)
    wake()
    return () => {
      clearTimeout(timer.current)
      pending.current++
      audio.dispose()
      document.removeEventListener('visibilitychange', syncSound)
      window.removeEventListener('keydown', key)
      document.removeEventListener('fullscreenchange', sync)
    }
  }, [])
  const [dpr, resolution] = useState(pixelRatio)
  useEffect(() => {
    const resize = () => resolution(pixelRatio())
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])
  return (
    <main onPointerMove={wake} onPointerDown={wake} className={visible ? 'visible' : 'immersive'}>
      <Canvas
        orthographic
        dpr={dpr}
        camera={{ near: 0.1, far: 74, position: [-9, 17, 18] }}
        gl={renderer}
        onClick={() => openPanel(false)}
        onDoubleClick={() => action('full')}
      >
        <Stage model={model} textures={textures} zoneRef={zoneRef} />
      </Canvas>
      {!capture && (
        <footer onFocus={wake} className={panel ? 'mixing' : ''}>
          <section>
            <svg viewBox="0 0 50 44" width="45" height="39" role="img" aria-label="07 号环线">
              <path
                d="M10 3H40L48 14 40 37 25 42 10 37 2 14Z"
                fill="#d4203c"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path d="M10 10H40" stroke="#ffc476" strokeWidth="3" />
              <text
                x="24"
                y="32"
                textAnchor="middle"
                fill="currentColor"
                fontSize="22"
                fontFamily="Helvetica Neue,Arial,sans-serif"
                fontWeight="900"
                fontStyle="italic"
              >
                07
              </text>
            </svg>
            <div>
              <strong>雾港环线</strong>
              <span ref={zoneRef}>雾港街</span>
            </div>
          </section>
          <nav aria-label="播放控制">
            <button onClick={() => action('play')} title={state.paused ? '播放 (Space)' : '暂停 (Space)'}>
              <Icon name={state.paused ? 'play' : 'pause'} />
            </button>
            <button onClick={() => action('rate')} title="切换速度 (S)">
              {rates[state.rate]}×
            </button>
            <div className="sound">
              <button
                className={state.sound}
                onClick={() => action('sound')}
                title={soundLabels[state.sound]}
                aria-label={soundLabels[state.sound]}
                aria-pressed={state.sound === 'on'}
              >
                <Icon name={state.sound} />
              </button>
              <button
                className="mix-toggle"
                title="调节配乐与音效"
                aria-label="调节配乐与音效"
                aria-expanded={panel}
                aria-controls={panel ? 'mixer' : undefined}
                onClick={() => openPanel((v) => !v)}
              >
                <Icon name="mix" />
              </button>
            </div>
            {panel && <Mixer levels={state.levels} adjust={adjust} />}
            {state.sound === 'error' && (
              <div className="audio-error" role="status">
                声音加载失败，请点击喇叭重试
              </div>
            )}
            {document.fullscreenEnabled && (
              <button onClick={() => action('full')} title="全屏 (F)">
                <Icon name={full ? 'collapse' : 'expand'} />
              </button>
            )}
          </nav>
        </footer>
      )}
    </main>
  )
}
const el = document.createElement('div')
el.id = 'state'
el.setAttribute('role', 'status')
el.textContent = '正在驶入雾港…'
document.body.appendChild(el)
prepareRenderer()
  .then((renderer) => {
    const loader = new GLTFLoader()
    const model = modelUrl.startsWith('data:')
      ? loader.parseAsync(Uint8Array.fromBase64(modelUrl.slice(modelUrl.indexOf(',') + 1)).buffer, '')
      : loader.loadAsync(modelUrl)
    Promise.all([model, streetMaterials()])
      .then(([{ scene }, textures]) =>
        createRoot(document.getElementById('root')).render(
          <Viewer model={scene} renderer={renderer} textures={textures} />,
        ),
      )
      .catch((error) => fail(error))
  })
  .catch((error) => fail(error, gpuMessage))
