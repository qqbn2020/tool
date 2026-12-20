import VideoFxTool, { type VideoFxToolProps } from '../../shared/runtime/VideoFxTool'

const controls: VideoFxToolProps['controls'] = [
  { key: 'w', label: '目标宽度（-2 为自动）', type: 'number', def: '720' },
]

const args: VideoFxToolProps['args'] = (i, o, v) => ['-i', i, '-vf', 'scale=' + v.w + ':-2', '-c:v', 'libx264', '-c:a', 'aac', o]

export default function Tool() {
  return <VideoFxTool description='按比例缩放视频分辨率。' controls={controls} args={args} outExt='mp4' outMime='video/mp4' />
}
