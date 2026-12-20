import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'
import { mapPixels } from '../../shared/runtime/imageLib'

const controls: ImageFxToolProps['controls'] = [
  { key: 'amt', label: '噪点强度（0 ~ 100）', type: 'range', def: '30', min: 0, max: 100 },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const a = Number(v.amt) || 0
      mapPixels(ctx, w, h, (r, g, b, al) => {
        const n = (Math.random() - 0.5) * a * 2
        return [r + n, g + n, b + n, al]
      })
    }

export default function Tool() {
  return <ImageFxTool description='给图片添加随机噪点颗粒效果。' controls={controls} process={process} />
}
