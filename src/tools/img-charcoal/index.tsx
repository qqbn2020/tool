import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'
import { clamp, luma } from '../../shared/runtime/imageLib'

const controls: ImageFxToolProps['controls'] = []

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const img = ctx.getImageData(0, 0, w, h)
      const d = img.data
      const src = new Uint8ClampedArray(d)
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const i = (y * w + x) * 4
        const L = luma(src[i], src[i + 1], src[i + 2])
        const gx = luma(src[i + 4], src[i + 5], src[i + 6]) - L
        const gy = luma(src[i + w * 4], src[i + w * 4 + 1], src[i + w * 4 + 2]) - L
        const edge = Math.abs(gx) + Math.abs(gy)
        const v = clamp(255 - edge * 2)
        d[i] = v; d[i + 1] = v; d[i + 2] = v
      }
      ctx.putImageData(img, 0, 0)
    }

export default function Tool() {
  return <ImageFxTool description='把图片转换为铅笔画素描风格。' controls={controls} process={process} />
}
