import AudioFxTool, { type AudioFxToolProps } from '../../shared/runtime/AudioFxTool'
import { changeSpeed } from '../../shared/runtime/audioLib'

const controls: AudioFxToolProps['controls'] = [
  { key: 'rate', label: '速度倍率（0.5 ~ 2）', type: 'range', def: '1.5', min: 0.5, max: 2, step: 0.1 },
]

const process: AudioFxToolProps['process'] = (buffer: AudioBuffer, ctx: AudioContext, v: Record<string, string>) => changeSpeed(ctx, buffer, Number(v.rate) || 1)

export default function Tool() {
  return <AudioFxTool description='改变音频播放速度（会同步改变音高）。' controls={controls} process={process} />
}
