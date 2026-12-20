import VideoFxTool, { type VideoFxToolProps } from '../../shared/runtime/VideoFxTool'

const controls: VideoFxToolProps['controls'] = [
  { key: 'text', label: '水印文字', type: 'text', def: 'ToolHub' },
  { key: 'size', label: '字号', type: 'range', def: '36', min: 12, max: 96 },
]

const args: VideoFxToolProps['args'] = (i, o, v) => ['-i', i, '-vf', "drawtext=text='" + v.text + "':fontsize=" + v.size + ":fontcolor=white@0.7:x=w-tw-20:y=h-th-20", '-c:v', 'libx264', '-c:a', 'aac', o]

export default function Tool() {
  return <VideoFxTool description='在视频右下角叠加文字水印。' controls={controls} args={args} outExt='mp4' outMime='video/mp4' notes='仅支持英文与数字水印（ffmpeg 默认字体不含中文字形）。' />
}
