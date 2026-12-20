import VideoFxTool, { type VideoFxToolProps } from '../../shared/runtime/VideoFxTool'

const controls: VideoFxToolProps['controls'] = [
  { key: 'ss', label: '开始时间（秒）', type: 'number', def: '0' },
  { key: 't', label: '持续时长（秒）', type: 'number', def: '10' },
]

const args: VideoFxToolProps['args'] = (i, o, v) => ['-ss', v.ss || '0', '-i', i, '-t', v.t || '10', '-c:v', 'libx264', '-c:a', 'aac', o]

export default function Tool() {
  return <VideoFxTool description='按起止时间截取视频片段。' controls={controls} args={args} outExt='mp4' outMime='video/mp4' />
}
