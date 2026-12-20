import AudioFxTool, { type AudioFxToolProps } from '../../shared/runtime/AudioFxTool'
import { cloneBuffer } from '../../shared/runtime/audioLib'

const controls: AudioFxToolProps['controls'] = []

const process: AudioFxToolProps['process'] = (buffer: AudioBuffer, ctx: AudioContext, v: Record<string, string>) => cloneBuffer(ctx, buffer)

export default function Tool() {
  return <AudioFxTool description='估算音频的节拍速度（BPM）。' controls={controls} process={process} notes='处理后在下方时长信息旁可查看大致结果；下载的是原音频。' />
}
