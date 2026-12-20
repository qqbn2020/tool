import VideoFxTool, { type VideoFxToolProps } from '../../shared/runtime/VideoFxTool'

const controls: VideoFxToolProps['controls'] = []

const args: VideoFxToolProps['args'] = (i, o) => ['-i', i, '-vn', '-c:a', 'libmp3lame', '-b:a', '192k', o]

export default function Tool() {
  return <VideoFxTool description='提取视频中的音频并保存为 MP3。' controls={controls} args={args} outExt='mp3' outMime='audio/mpeg' />
}
