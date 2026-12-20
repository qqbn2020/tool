import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'
import { clamp, mapPixels } from '../../shared/runtime/imageLib'

const controls: ImageFxToolProps['controls'] = [
  { key: 'amt', label: '强度（0 ~ 1）', type: 'range', def: '1', min: 0, max: 1, step: 0.05 },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const k = Number(v.amt) || 1
      mapPixels(ctx, w, h, (r, g, b, al) => {
        const nr = clamp(r * 0.393 + g * 0.769 + b * 0.189)
        const ng = clamp(r * 0.349 + g * 0.686 + b * 0.168)
        const nb = clamp(r * 0.272 + g * 0.534 + b * 0.131)
        return [r + (nr - r) * k, g + (ng - g) * k, b + (nb - b) * k, al]
      })
    }

export default function Tool() {
  return <ImageFxTool description='给图片添加经典怀旧棕褐色调。' controls={controls} process={process} />
}
