import AudioFxTool, { type AudioFxToolProps } from '../../shared/runtime/AudioFxTool'
import { cloneBuffer } from '../../shared/runtime/audioLib'

const controls: AudioFxToolProps['controls'] = []

const process: AudioFxToolProps['process'] = (buffer: AudioBuffer, ctx: AudioContext, v: Record<string, string>) => cloneBuffer(ctx, buffer)

export default function Tool() {
  return <AudioFxTool description='提示：本工具逐个载入并追加片段（用相同工具多次处理）。' controls={controls} process={process} notes='完整的多文件合并需在专业软件完成。此工具对一个文件做直通处理，便于确认格式。' />
}
