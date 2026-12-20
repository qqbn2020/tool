import VideoFxTool, { type VideoFxToolProps } from '../../shared/runtime/VideoFxTool'

const controls: VideoFxToolProps['controls'] = [
  { key: 'b', label: '亮度（-1 ~ 1）', type: 'range', def: '0.1', min: -1, max: 1, step: 0.05 },
  { key: 'c', label: '对比度（0.5 ~ 2）', type: 'range', def: '1', min: 0.5, max: 2, step: 0.05 },
]

const args: VideoFxToolProps['args'] = (i, o, v) => ['-i', i, '-vf', 'eq=brightness=' + v.b + ':contrast=' + v.c, '-c:v', 'libx264', '-c:a', 'aac', o]

export default function Tool() {
  return <VideoFxTool description='调整视频画面亮度与对比度。' controls={controls} args={args} outExt='mp4' outMime='video/mp4' />
}
