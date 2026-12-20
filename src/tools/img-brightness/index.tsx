import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'
import { mapPixels } from '../../shared/runtime/imageLib'

const controls: ImageFxToolProps['controls'] = [
  { key: 'amount', label: '亮度（-255 ~ 255）', type: 'range', def: '30', min: -255, max: 255 },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const a = Number(v.amount) || 0
      mapPixels(ctx, w, h, (r, g, b, al) => [r + a, g + a, b + a, al])
    }

export default function Tool() {
  return <ImageFxTool description='调整图片亮度，正值变亮、负值变暗。' controls={controls} process={process} />
}
