import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'

const controls: ImageFxToolProps['controls'] = []

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {}

export default function Tool() {
  return <ImageFxTool description='在图片上叠加提示文字，用于配合浏览器查看 Data URI。' controls={controls} process={process} notes='完整 Data URI 需在浏览器控制台导出。此工具预览图片，可用下载功能保存。' />
}
