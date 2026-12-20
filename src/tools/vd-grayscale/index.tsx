import VideoFxTool, { type VideoFxToolProps } from '../../shared/runtime/VideoFxTool'

const controls: VideoFxToolProps['controls'] = []

const args: VideoFxToolProps['args'] = (i, o) => ['-i', i, '-vf', 'format=gray', '-c:v', 'libx264', '-c:a', 'aac', o]

export default function Tool() {
  return <VideoFxTool description='把视频转换为黑白灰度效果。' controls={controls} args={args} outExt='mp4' outMime='video/mp4' />
}
