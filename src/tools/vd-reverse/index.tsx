import VideoFxTool, { type VideoFxToolProps } from '../../shared/runtime/VideoFxTool'

const controls: VideoFxToolProps['controls'] = []

const args: VideoFxToolProps['args'] = (i, o) => ['-i', i, '-vf', 'reverse', '-an', '-c:v', 'libx264', o]

export default function Tool() {
  return <VideoFxTool description='把视频画面倒序播放。' controls={controls} args={args} outExt='mp4' outMime='video/mp4' notes='倒放处理较慢，建议使用较短视频。' />
}
