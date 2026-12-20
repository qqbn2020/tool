import VideoFxTool, { type VideoFxToolProps } from '../../shared/runtime/VideoFxTool'

const controls: VideoFxToolProps['controls'] = []

const args: VideoFxToolProps['args'] = (i, o) => ['-i', i, '-an', '-c:v', 'copy', o]

export default function Tool() {
  return <VideoFxTool description='移除视频中的音频轨道。' controls={controls} args={args} outExt='mp4' outMime='video/mp4' />
}
