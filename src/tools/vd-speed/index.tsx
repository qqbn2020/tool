import VideoFxTool, { type VideoFxToolProps } from '../../shared/runtime/VideoFxTool'

const controls: VideoFxToolProps['controls'] = [
  { key: 'rate', label: '速度倍率（0.5 ~ 3）', type: 'range', def: '2', min: 0.5, max: 3, step: 0.25 },
]

const args: VideoFxToolProps['args'] = (i, o, v) => {
      const r = Number(v.rate) || 1
      return ['-i', i, '-filter:v', 'setpts=' + (1 / r).toFixed(3) + '*PTS', '-filter:a', 'atempo=' + r, '-c:v', 'libx264', o]
    }

export default function Tool() {
  return <VideoFxTool description='调整视频播放速度（画面与声音同步变速）。' controls={controls} args={args} outExt='mp4' outMime='video/mp4' />
}
