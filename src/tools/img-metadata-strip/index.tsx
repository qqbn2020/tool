import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'

const controls: ImageFxToolProps['controls'] = []

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const img = ctx.getImageData(0, 0, w, h)
      ctx.putImageData(img, 0, 0)
    }

export default function Tool() {
  return <ImageFxTool description='通过重绘画布清除图片中的 EXIF、GPS 等元数据，保护隐私。' controls={controls} process={process} notes='重绘会丢弃原图的所有元数据（EXIF/GPS/软件信息等），仅保留像素内容。' />
}
