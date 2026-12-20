import AudioFxTool, { type AudioFxToolProps } from '../../shared/runtime/AudioFxTool'
import { sliceBuffer } from '../../shared/runtime/audioLib'

const controls: AudioFxToolProps['controls'] = [
  { key: 'start', label: '开始时间（秒）', type: 'number', def: '0' },
  { key: 'end', label: '结束时间（秒）', type: 'number', def: '10' },
]

const process: AudioFxToolProps['process'] = (buffer: AudioBuffer, ctx: AudioContext, v: Record<string, string>) => {
      const start = Number(v.start) || 0
      const end = v.end ? Number(v.end) : buffer.duration
      return sliceBuffer(ctx, buffer, start, end)
    }

export default function Tool() {
  return <AudioFxTool description='按起止时间裁剪音频片段。' controls={controls} process={process} notes='结束时间留空或超过时长则截取到结尾。可先载入音频查看总时长。' />
}
