import VideoFxTool, { type VideoFxToolProps } from '../../shared/runtime/VideoFxTool'

const controls: VideoFxToolProps['controls'] = []

const args: VideoFxToolProps['args'] = (i, o) => ['-i', i, '-c:v', 'libx264', '-c:a', 'aac', '-movflags', '+faststart', o]

export default function Tool() {
  return <VideoFxTool description='把各种视频格式统一转换为 MP4（H.264）。' controls={controls} args={args} outExt='mp4' outMime='video/mp4' />
}
