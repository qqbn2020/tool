import AudioFxTool, { type AudioFxToolProps } from '../../shared/runtime/AudioFxTool'
import { cloneBuffer, concatBuffers, sliceBuffer } from '../../shared/runtime/audioLib'

const controls: AudioFxToolProps['controls'] = [
  { key: 'th', label: '静音阈值（-60 ~ -10 dB）', type: 'range', def: '-40', min: -60, max: -10 },
]

const process: AudioFxToolProps['process'] = (buffer: AudioBuffer, ctx: AudioContext, v: Record<string, string>) => {
      const th = Math.pow(10, (Number(v.th) || -40) / 20)
      const sr = buffer.sampleRate
      const win = Math.floor(sr * 0.02)
      const chunks = [] as any[]
      const d = buffer.getChannelData(0)
      let start = 0
      for (let i = 0; i < d.length; i += win) {
        let peak = 0
        for (let j = i; j < Math.min(i + win, d.length); j++) peak = Math.max(peak, Math.abs(d[j]))
        if (peak >= th && start === 0) start = i
        if (peak < th && start > 0) {
          if (i - start > win) chunks.push(sliceBuffer(ctx, buffer, start / sr, i / sr))
          start = 0
        }
      }
      if (start > 0) chunks.push(sliceBuffer(ctx, buffer, start / sr, d.length / sr))
      return chunks.length ? concatBuffers(ctx, chunks) : cloneBuffer(ctx, buffer)
    }

export default function Tool() {
  return <AudioFxTool description='自动检测并剪除音频中的静音片段。' controls={controls} process={process} notes='将低于阈值的连续片段视为静音并移除，适合处理录音。' />
}
