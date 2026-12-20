import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'
import { mapPixels, luma, hexToRgb } from '../../shared/runtime/imageLib'

const controls: ImageFxToolProps['controls'] = [
  { key: 'color', label: '着色颜色', type: 'color', def: '#3b82f6' },
  { key: 'amt', label: '强度（0 ~ 1）', type: 'range', def: '0.7', min: 0, max: 1, step: 0.05 },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const [tr, tg, tb] = hexToRgb(v.color)
      const k = Number(v.amt) || 0
      mapPixels(ctx, w, h, (r, g, b, al) => {
        const L = luma(r, g, b)
        return [L + (tr - L) * k * (L / 255 + 0.3), L + (tg - L) * k * (L / 255 + 0.3), L + (tb - L) * k * (L / 255 + 0.3), al]
      })
    }

export default function Tool() {
  return <ImageFxTool description='用指定颜色给图片着色，保留明暗层次。' controls={controls} process={process} />
}
