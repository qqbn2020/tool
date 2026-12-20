import VideoFxTool, { type VideoFxToolProps } from '../../shared/runtime/VideoFxTool'

const controls: VideoFxToolProps['controls'] = [
  { key: 'fps', label: '帧率', type: 'range', def: '12', min: 5, max: 25 },
  { key: 'w', label: '宽度（0 为原尺寸）', type: 'number', def: '480' },
]

const args: VideoFxToolProps['args'] = (i, o, v) => {
      const a = ['-i', i, '-vf', 'fps=' + v.fps + (Number(v.w) > 0 ? ',scale=' + v.w + ':-1' : ''), '-an', o]
      return a
    }

export default function Tool() {
  return <VideoFxTool description='把视频片段转换为 GIF 动图。' controls={controls} args={args} outExt='gif' outMime='image/gif' notes='建议选取较短片段，GIF 体积会很大。' />
}
