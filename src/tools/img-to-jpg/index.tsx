import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'

const controls: ImageFxToolProps['controls'] = []

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const img = ctx.getImageData(0, 0, w, h)
      const d = img.data
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 255) {
          const a = d[i + 3] / 255
          d[i] = d[i] * a + 255 * (1 - a)
          d[i + 1] = d[i + 1] * a + 255 * (1 - a)
          d[i + 2] = d[i + 2] * a + 255 * (1 - a)
          d[i + 3] = 255
        }
      }
      ctx.putImageData(img, 0, 0)
    }

export default function Tool() {
  return <ImageFxTool description='把 PNG 等图片转换为 JPG 格式。透明区域将填充为白色。' controls={controls} process={process} ext='jpg' />
}
