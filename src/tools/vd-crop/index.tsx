import VideoFxTool, { type VideoFxToolProps } from '../../shared/runtime/VideoFxTool'

const controls: VideoFxToolProps['controls'] = [
  { key: 'w', label: '宽度', type: 'number', def: '720' },
  { key: 'h', label: '高度', type: 'number', def: '1280' },
  { key: 'x', label: '左上角 X', type: 'number', def: '0' },
  { key: 'y', label: '左上角 Y', type: 'number', def: '0' },
]

const args: VideoFxToolProps['args'] = (i, o, v) => ['-i', i, '-vf', 'crop=' + v.w + ':' + v.h + ':' + v.x + ':' + v.y, '-c:v', 'libx264', o]

export default function Tool() {
  return <VideoFxTool description='按宽高和位置裁剪视频画面。' controls={controls} args={args} outExt='mp4' outMime='video/mp4' />
}
