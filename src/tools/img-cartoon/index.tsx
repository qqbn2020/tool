import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'
import { mapPixels, convolve } from '../../shared/runtime/imageLib'

const controls: ImageFxToolProps['controls'] = [
  { key: 'levels', label: '色阶数', type: 'range', def: '6', min: 3, max: 16 },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const n = Number(v.levels) || 6
      const step = 255 / (n - 1)
      mapPixels(ctx, w, h, (r, g, b, al) => [Math.round(r / step) * step, Math.round(g / step) * step, Math.round(b / step) * step, al])
      convolve(ctx, w, h, [0, -1, 0, -1, 4, -1, 0, -1, 0])
    }

export default function Tool() {
  return <ImageFxTool description='边缘检测结合色阶简化，生成卡通动画风格图片。' controls={controls} process={process} />
}
