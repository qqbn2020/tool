import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'
import { mapPixels } from '../../shared/runtime/imageLib'

const controls: ImageFxToolProps['controls'] = [
  { key: 'f', label: '对比度系数（1 为原图）', type: 'range', def: '1.5', min: 0, max: 3, step: 0.05 },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const f = Number(v.f) || 1
      mapPixels(ctx, w, h, (r, g, b, al) => [(r - 128) * f + 128, (g - 128) * f + 128, (b - 128) * f + 128, al])
    }

export default function Tool() {
  return <ImageFxTool description='调整图片对比度，让明暗层次更分明。' controls={controls} process={process} />
}
