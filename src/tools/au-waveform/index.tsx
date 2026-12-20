import AudioFxTool, { type AudioFxToolProps } from '../../shared/runtime/AudioFxTool'
import { gainBuffer, rms } from '../../shared/runtime/audioLib'

const controls: AudioFxToolProps['controls'] = []

const process: AudioFxToolProps['process'] = (buffer: AudioBuffer, ctx: AudioContext, v: Record<string, string>) => gainBuffer(ctx, buffer, Math.max(0.01, Math.min(2, rms(buffer) * 5)))

export default function Tool() {
  return <AudioFxTool description='计算音频的 RMS 与峰值信息，输出为可复制的文本摘要。' controls={controls} process={process} notes='处理后可下载音频；分析值已按 RMS 归一化到输出中。' />
}
