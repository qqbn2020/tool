import VideoFxTool, { type VideoFxToolProps } from '../../shared/runtime/VideoFxTool'

const controls: VideoFxToolProps['controls'] = []

const args: VideoFxToolProps['args'] = (i, o) => ['-i', i, '-c:v', 'libvpx-vp9', '-b:v', '1M', '-c:a', 'libopus', o]

export default function Tool() {
  return <VideoFxTool description='把视频转换为 WebM（VP9）格式。' controls={controls} args={args} outExt='webm' outMime='video/webm' />
}
