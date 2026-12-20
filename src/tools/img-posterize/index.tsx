import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'
import { mapPixels } from '../../shared/runtime/imageLib'

const controls: ImageFxToolProps['controls'] = [
  { key: 'levels', label: '色阶数（2 ~ 16）', type: 'range', def: '4', min: 2, max: 16 },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const n = Number(v.levels) || 4
      const step = 255 / (n - 1)
      mapPixels(ctx, w, h, (r, g, b, al) => [Math.round(r / step) * step, Math.round(g / step) * step, Math.round(b / step) * step, al])
    }

export default function Tool() {
  return <ImageFxTool description='减少每个颜色通道的色阶数量，产生海报化效果。' controls={controls} process={process} />
}
