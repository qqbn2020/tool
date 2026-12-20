/** 音频处理辅助函数，供数据驱动生成的音频工具复用 */

/** 复制 AudioBuffer 到新的可写 buffer */
export function cloneBuffer(ctx: AudioContext, src: AudioBuffer): AudioBuffer {
  const out = ctx.createBuffer(src.numberOfChannels, src.length, src.sampleRate)
  for (let c = 0; c < src.numberOfChannels; c++) out.copyToChannel(src.getChannelData(c), c)
  return out
}

/** 按倍率改变播放速度（同时改变音高），即用重采样 */
export function changeSpeed(ctx: AudioContext, src: AudioBuffer, rate: number): AudioBuffer {
  const newLen = Math.max(1, Math.floor(src.length / rate))
  const out = ctx.createBuffer(src.numberOfChannels, newLen, src.sampleRate)
  for (let c = 0; c < src.numberOfChannels; c++) {
    const data = src.getChannelData(c)
    const dst = out.getChannelData(c)
    for (let i = 0; i < newLen; i++) {
      const pos = i * rate
      const i0 = Math.floor(pos)
      const frac = pos - i0
      dst[i] = i0 + 1 < data.length ? data[i0] * (1 - frac) + data[i0 + 1] * frac : data[Math.min(i0, data.length - 1)] || 0
    }
  }
  return out
}

/** 倒放 */
export function reverseBuffer(ctx: AudioContext, src: AudioBuffer): AudioBuffer {
  const out = ctx.createBuffer(src.numberOfChannels, src.length, src.sampleRate)
  for (let c = 0; c < src.numberOfChannels; c++) {
    const data = src.getChannelData(c)
    const dst = out.getChannelData(c)
    for (let i = 0; i < data.length; i++) dst[i] = data[data.length - 1 - i]
  }
  return out
}

/** 音量缩放 */
export function gainBuffer(ctx: AudioContext, src: AudioBuffer, gain: number): AudioBuffer {
  const out = cloneBuffer(ctx, src)
  for (let c = 0; c < out.numberOfChannels; c++) {
    const d = out.getChannelData(c)
    for (let i = 0; i < d.length; i++) d[i] *= gain
  }
  return out
}

/** 淡入淡出，fadeIn/fadeOut 为秒 */
export function fadeBuffer(ctx: AudioContext, src: AudioBuffer, fadeIn: number, fadeOut: number): AudioBuffer {
  const out = cloneBuffer(ctx, src)
  const sr = src.sampleRate
  const fi = Math.floor(fadeIn * sr)
  const fo = Math.floor(fadeOut * sr)
  for (let c = 0; c < out.numberOfChannels; c++) {
    const d = out.getChannelData(c)
    for (let i = 0; i < d.length; i++) {
      let g = 1
      if (i < fi) g = i / fi
      if (i > d.length - fo) g = Math.min(g, (d.length - i) / fo)
      d[i] *= g
    }
  }
  return out
}

/** 音量标准化到目标峰值 */
export function normalizeBuffer(ctx: AudioContext, src: AudioBuffer, target = 0.95): AudioBuffer {
  let peak = 0
  for (let c = 0; c < src.numberOfChannels; c++) {
    const d = src.getChannelData(c)
    for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]))
  }
  if (peak === 0) return cloneBuffer(ctx, src)
  return gainBuffer(ctx, src, target / peak)
}

/** 拼接多个 buffer */
export function concatBuffers(ctx: AudioContext, buffers: AudioBuffer[]): AudioBuffer {
  const ch = buffers[0]?.numberOfChannels || 1
  const sr = buffers[0]?.sampleRate || 44100
  const total = buffers.reduce((s, b) => s + b.length, 0)
  const out = ctx.createBuffer(ch, total, sr)
  let off = 0
  for (const b of buffers) {
    for (let c = 0; c < ch; c++) out.copyToChannel(b.getChannelData(Math.min(c, b.numberOfChannels - 1)), c, off)
    off += b.length
  }
  return out
}

/** 截取片段（秒） */
export function sliceBuffer(ctx: AudioContext, src: AudioBuffer, start: number, end: number): AudioBuffer {
  const sr = src.sampleRate
  const s = Math.max(0, Math.floor(start * sr))
  const e = Math.min(src.length, Math.floor(end * sr))
  const len = Math.max(1, e - s)
  const out = ctx.createBuffer(src.numberOfChannels, len, sr)
  for (let c = 0; c < src.numberOfChannels; c++) {
    const d = src.getChannelData(c)
    out.copyToChannel(d.slice(s, e), c)
  }
  return out
}

/** 计算 RMS 音量 */
export function rms(buffer: AudioBuffer): number {
  let sum = 0, n = 0
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const d = buffer.getChannelData(c)
    for (let i = 0; i < d.length; i += 8) { sum += d[i] * d[i]; n++ }
  }
  return n ? Math.sqrt(sum / n) : 0
}

/** 检测近似节拍 BPM（基于能量峰值间隔） */
export function detectBpm(buffer: AudioBuffer): number {
  const d = buffer.getChannelData(0)
  const sr = buffer.sampleRate
  const win = Math.floor(sr * 0.05)
  const energies: number[] = []
  for (let i = 0; i + win < d.length; i += win) {
    let e = 0
    for (let j = i; j < i + win; j += 4) e += d[j] * d[j]
    energies.push(e)
  }
  const peaks: number[] = []
  for (let i = 1; i < energies.length - 1; i++) {
    if (energies[i] > energies[i - 1] && energies[i] > energies[i + 1] && energies[i] > 0) peaks.push(i)
  }
  if (peaks.length < 2) return 0
  const intervals: number[] = []
  for (let i = 1; i < peaks.length; i++) intervals.push((peaks[i] - peaks[i - 1]) * 0.05)
  const avg = intervals.reduce((a, b) => a + b, 0) / intervals.length
  let bpm = avg > 0 ? 60 / avg : 0
  while (bpm < 60) bpm *= 2
  while (bpm > 180) bpm /= 2
  return Math.round(bpm)
}
