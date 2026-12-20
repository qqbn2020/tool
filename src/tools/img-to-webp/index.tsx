import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'

const controls: ImageFxToolProps['controls'] = []

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {}

export default function Tool() {
  return <ImageFxTool description='把图片转换为 WebP 格式，加载更快体积更小。' controls={controls} process={process} ext='webp' notes='点击「下载图片」即可保存为 WebP 格式。WebP 通常比 JPG 小 25-35%。' />
}
