import VideoFxTool, { type VideoFxToolProps } from '../../shared/runtime/VideoFxTool'

const controls: VideoFxToolProps['controls'] = [
  { key: 'mode', label: '处理方式', type: 'select', def: 'hflip', options: [{"value":"hflip","label":"水平镜像"},{"value":"vflip","label":"垂直镜像"},{"value":"90","label":"顺时针 90°"},{"value":"180","label":"旋转 180°"},{"value":"270","label":"逆时针 90°"}] },
]

const args: VideoFxToolProps['args'] = (i, o, v) => {
      const tf = v.mode === '90' ? 'transpose=1' : v.mode === '270' ? 'transpose=2' : v.mode === '180' ? 'hflip,vflip' : v.mode === 'vflip' ? 'vflip' : 'hflip'
      return ['-i', i, '-vf', tf, '-c:v', 'libx264', '-c:a', 'aac', o]
    }

export default function Tool() {
  return <VideoFxTool description='旋转或水平/垂直翻转视频画面。' controls={controls} args={args} outExt='mp4' outMime='video/mp4' />
}
