import AudioFxTool, { type AudioFxToolProps } from '../../shared/runtime/AudioFxTool'

const controls: AudioFxToolProps['controls'] = []

const process: AudioFxToolProps['process'] = (buffer: AudioBuffer, ctx: AudioContext, v: Record<string, string>) => {
      const out = ctx.createBuffer(1, buffer.length, buffer.sampleRate)
      const dst = out.getChannelData(0)
      for (let c = 0; c < buffer.numberOfChannels; c++) {
        const d = buffer.getChannelData(c)
        for (let i = 0; i < d.length; i++) dst[i] += d[c] / buffer.numberOfChannels
      }
      return out
    }

export default function Tool() {
  return <AudioFxTool description='把立体声混合为单声道，减小体积。' controls={controls} process={process} />
}
