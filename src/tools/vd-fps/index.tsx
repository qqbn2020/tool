import VideoFxTool, { type VideoFxToolProps } from '../../shared/runtime/VideoFxTool'

const controls: VideoFxToolProps['controls'] = [
  { key: 'fps', label: '目标帧率', type: 'select', def: '30', options: [{"value":"15","label":"15 fps"},{"value":"24","label":"24 fps"},{"value":"30","label":"30 fps"},{"value":"60","label":"60 fps"}] },
]

const args: VideoFxToolProps['args'] = (i, o, v) => ['-i', i, '-r', v.fps, '-c:v', 'libx264', '-c:a', 'aac', o]

export default function Tool() {
  return <VideoFxTool description='修改视频帧率，如 24fps、30fps、60fps。' controls={controls} args={args} outExt='mp4' outMime='video/mp4' />
}
