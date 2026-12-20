import AudioFxTool, { type AudioFxToolProps } from '../../shared/runtime/AudioFxTool'

const controls: AudioFxToolProps['controls'] = []

const process: AudioFxToolProps['process'] = (buffer: AudioBuffer, ctx: AudioContext, v: Record<string, string>) => {
      const out = ctx.createBuffer(1, buffer.length, buffer.sampleRate)
      if (buffer.numberOfChannels > 1) out.copyToChannel(buffer.getChannelData(1), 0)
      else if (buffer.numberOfChannels > 0) out.copyToChannel(buffer.getChannelData(0), 0)
      return out
    }

export default function Tool() {
  return <AudioFxTool description='提取立体声的右声道为单声道音频。' controls={controls} process={process} />
}
