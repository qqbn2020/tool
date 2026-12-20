import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'
import { mapPixels, luma } from '../../shared/runtime/imageLib'

const controls: ImageFxToolProps['controls'] = [
  { key: 'scale', label: '像素缩放', type: 'range', def: '4', min: 1, max: 12 },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
      mapPixels(ctx, w, h, (r, g, b, al, x, y) => {
        const L = luma(r, g, b)
        const threshold = bayer[(y % 4) * 4 + (x % 4)] * 16
        const v2 = L + threshold - 128 > 128 ? 255 : 0
        return [v2, v2, v2, al]
      })
    }

export default function Tool() {
  return <ImageFxTool description='用有序抖动算法生成复古点阵黑白画。' controls={controls} process={process} />
}
