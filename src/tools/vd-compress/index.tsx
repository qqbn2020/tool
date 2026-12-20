import VideoFxTool, { type VideoFxToolProps } from '../../shared/runtime/VideoFxTool'

const controls: VideoFxToolProps['controls'] = [
  { key: 'crf', label: 'CRF 质量（18 高质量 ~ 34 低质量）', type: 'range', def: '26', min: 18, max: 34 },
]

const args: VideoFxToolProps['args'] = (i, o, v) => ['-i', i, '-c:v', 'libx264', '-crf', v.crf, '-c:a', 'aac', '-b:a', '128k', o]

export default function Tool() {
  return <VideoFxTool description='降低视频码率以减小文件体积，可设置 CRF 质量。' controls={controls} args={args} outExt='mp4' outMime='video/mp4' notes='CRF 越大体积越小但画质越低，一般推荐 23-28。' />
}
