import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'
import { mapPixels } from '../../shared/runtime/imageLib'

const controls: ImageFxToolProps['controls'] = [
  { key: 'amt', label: '暗角强度（0 ~ 1）', type: 'range', def: '0.6', min: 0, max: 1, step: 0.05 },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const k = Number(v.amt) || 0.6
      const cx = w / 2, cy = h / 2
      const maxD = Math.sqrt(cx * cx + cy * cy)
      mapPixels(ctx, w, h, (r, g, b, al, x, y) => {
        const d = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2) / maxD
        const f = 1 - k * Math.pow(d, 2)
        return [r * f, g * f, b * f, al]
      })
    }

export default function Tool() {
  return <ImageFxTool description='给图片四周添加暗角，突出中心主体。' controls={controls} process={process} />
}
