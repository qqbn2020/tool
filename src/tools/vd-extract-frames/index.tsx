import VideoFxTool, { type VideoFxToolProps } from '../../shared/runtime/VideoFxTool'

const controls: VideoFxToolProps['controls'] = [
  { key: 'fps', label: '每秒抽帧数', type: 'range', def: '1', min: 1, max: 10 },
]

const args: VideoFxToolProps['args'] = (i, o, v) => ['-i', i, '-vf', 'fps=' + v.fps, '-frames:v', '1', o]

export default function Tool() {
  return <VideoFxTool description='按间隔抽取视频帧（输出为序列，本工具演示首个时间点）。' controls={controls} args={args} outExt='png' outMime='image/png' notes='ffmpeg 帧序列输出为多文件，浏览器环境仅取首帧 PNG。' />
}
