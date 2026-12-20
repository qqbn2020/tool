import VideoFxTool, { type VideoFxToolProps } from '../../shared/runtime/VideoFxTool'

const controls: VideoFxToolProps['controls'] = []

const args: VideoFxToolProps['args'] = (i, o) => ['-i', i, '-t', '1', '-c', 'copy', o]

export default function Tool() {
  return <VideoFxTool description='通过重新封装读取视频基本信息（输出一个短片段用于确认可解析）。' controls={controls} args={args} outExt='mp4' outMime='video/mp4' notes='完整元数据建议使用本地播放器查看。此工具输出前 1 秒片段用于验证。' />
}
