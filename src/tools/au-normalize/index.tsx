import AudioFxTool, { type AudioFxToolProps } from '../../shared/runtime/AudioFxTool'
import { normalizeBuffer } from '../../shared/runtime/audioLib'

const controls: AudioFxToolProps['controls'] = [
  { key: 'target', label: '目标峰值（0 ~ 1）', type: 'range', def: '0.95', min: 0.1, max: 1, step: 0.05 },
]

const process: AudioFxToolProps['process'] = (buffer: AudioBuffer, ctx: AudioContext, v: Record<string, string>) => normalizeBuffer(ctx, buffer, Number(v.target) || 0.95)

export default function Tool() {
  return <AudioFxTool description='把音频峰值提升到统一响度，避免忽大忽小。' controls={controls} process={process} />
}
