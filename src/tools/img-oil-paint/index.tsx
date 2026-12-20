import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'
import { mapPixels, convolve } from '../../shared/runtime/imageLib'

const controls: ImageFxToolProps['controls'] = [
  { key: 'levels', label: '色阶简化', type: 'range', def: '8', min: 2, max: 20 },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const n = Number(v.levels) || 8
      const step = 255 / (n - 1)
      convolve(ctx, w, h, [0, -1, 0, -1, 5, -1, 0, -1, 0])
      mapPixels(ctx, w, h, (r, g, b, al) => [Math.round(r / step) * step, Math.round(g / step) * step, Math.round(b / step) * step, al])
    }

export default function Tool() {
  return <ImageFxTool description='简化颜色并增强边缘，模拟油画笔触效果。' controls={controls} process={process} />
}
