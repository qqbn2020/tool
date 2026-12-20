import AudioFxTool, { type AudioFxToolProps } from '../../shared/runtime/AudioFxTool'
import { gainBuffer } from '../../shared/runtime/audioLib'

const controls: AudioFxToolProps['controls'] = [
  { key: 'g', label: '音量倍数（1 为原音量）', type: 'range', def: '1.5', min: 0, max: 4, step: 0.1 },
]

const process: AudioFxToolProps['process'] = (buffer: AudioBuffer, ctx: AudioContext, v: Record<string, string>) => gainBuffer(ctx, buffer, Number(v.g) || 1)

export default function Tool() {
  return <AudioFxTool description='调整音频整体音量，可放大或降低。' controls={controls} process={process} />
}
