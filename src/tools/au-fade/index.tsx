import AudioFxTool, { type AudioFxToolProps } from '../../shared/runtime/AudioFxTool'
import { fadeBuffer } from '../../shared/runtime/audioLib'

const controls: AudioFxToolProps['controls'] = [
  { key: 'fi', label: '淡入时长（秒）', type: 'range', def: '1', min: 0, max: 10, step: 0.5 },
  { key: 'fo', label: '淡出时长（秒）', type: 'range', def: '1', min: 0, max: 10, step: 0.5 },
]

const process: AudioFxToolProps['process'] = (buffer: AudioBuffer, ctx: AudioContext, v: Record<string, string>) => fadeBuffer(ctx, buffer, Number(v.fi) || 0, Number(v.fo) || 0)

export default function Tool() {
  return <AudioFxTool description='给音频开头和结尾添加淡入淡出效果。' controls={controls} process={process} />
}
