import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'
import { mapPixels } from '../../shared/runtime/imageLib'

const controls: ImageFxToolProps['controls'] = [
  { key: 'g', label: 'Gamma（0.2 ~ 3）', type: 'range', def: '1', min: 0.2, max: 3, step: 0.05 },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const gamma = Number(v.g) || 1
      const lut = new Array(256)
      for (let i = 0; i < 256; i++) lut[i] = 255 * Math.pow(i / 255, 1 / gamma)
      mapPixels(ctx, w, h, (r, g, b, al) => [lut[r], lut[g], lut[b], al])
    }

export default function Tool() {
  return <ImageFxTool description='通过 Gamma 值调整图片中间调明暗。' controls={controls} process={process} />
}
