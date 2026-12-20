import VideoFxTool, { type VideoFxToolProps } from '../../shared/runtime/VideoFxTool'

const controls: VideoFxToolProps['controls'] = [
  { key: 'ss', label: '时间点（秒）', type: 'number', def: '5' },
]

const args: VideoFxToolProps['args'] = (i, o, v) => ['-ss', v.ss || '0', '-i', i, '-frames:v', '1', o]

export default function Tool() {
  return <VideoFxTool description='截取视频中指定时间点的画面为 PNG 图片。' controls={controls} args={args} outExt='png' outMime='image/png' />
}
