import AudioFxTool, { type AudioFxToolProps } from '../../shared/runtime/AudioFxTool'
import { reverseBuffer } from '../../shared/runtime/audioLib'

const controls: AudioFxToolProps['controls'] = []

const process: AudioFxToolProps['process'] = (buffer: AudioBuffer, ctx: AudioContext, v: Record<string, string>) => reverseBuffer(ctx, buffer)

export default function Tool() {
  return <AudioFxTool description='把音频从头到尾倒序播放。' controls={controls} process={process} />
}
