import score from '../audio/score.mp3?url'
import ambience from '../audio/ambience.mp3?url'

export const period = 60
const padding = 0.24
const fade = 0.012

async function decode(context, url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error('声音文件加载失败')
  const buffer = await context.decodeAudioData(await response.arrayBuffer())
  if (buffer.duration < period + padding) throw new Error('声音文件长度不足')
  return buffer
}

export function soundtrack() {
  let context, loading, clips, active

  async function prepare() {
    context ??= new AudioContext({ latencyHint: 'interactive', sampleRate: 48000 })
    loading ??= Promise.all([score, ambience].map((url) => decode(context, url)))
    try {
      const [buffers] = await Promise.all([loading, context.resume()])
      clips = buffers
    } catch (error) {
      loading = undefined
      throw error
    }
  }

  function stop() {
    if (!active) return
    const now = context.currentTime
    const { output, sources } = active
    output.gain.cancelAndHoldAtTime(now)
    output.gain.linearRampToValueAtTime(0, now + fade)
    for (const source of sources) source.stop(now + fade)
    active = null
  }

  function play(time, rate, levels) {
    stop()
    const output = context.createGain()
    output.gain.value = 0
    output.connect(context.destination)
    const gains = levels.map((level) => {
      const gain = context.createGain()
      gain.gain.value = level / 100
      gain.connect(output)
      return gain
    })
    const sources = clips.map((buffer, i) => {
      const source = context.createBufferSource()
      source.buffer = buffer
      source.loop = true
      source.loopStart = padding
      source.loopEnd = padding + period
      source.playbackRate.value = rate
      source.connect(gains[i])
      return source
    })
    const start = context.currentTime + fade
    output.gain.setValueAtTime(0, start)
    output.gain.linearRampToValueAtTime(1, start + fade)
    for (const source of sources) source.start(start, padding + time)
    active = { start, time, rate, output, sources, gains, elapsed: 0 }
  }

  function level(index, value) {
    if (active) active.gains[index].gain.setTargetAtTime(value / 100, context.currentTime, 0.012)
  }

  function position() {
    if (!active) return null
    const stamp = context.getOutputTimestamp()
    const outputTime = stamp.contextTime + (performance.now() - stamp.performanceTime) / 1000
    const now = Math.min(context.currentTime, outputTime)
    active.elapsed = Math.max(active.elapsed, now - active.start)
    return (active.time + active.elapsed * active.rate) % period
  }

  function dispose() {
    stop()
    context?.close()
    context = loading = clips = undefined
  }

  return { prepare, stop, play, level, position, dispose }
}
