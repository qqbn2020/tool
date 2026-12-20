import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'
import { mapPixels, luma } from '../../shared/runtime/imageLib'

const controls: ImageFxToolProps['controls'] = [
  { key: 's', label: '饱和度（0 ~ 3）', type: 'range', def: '1.5', min: 0, max: 3, step: 0.05 },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const s = Number(v.s) || 1
      mapPixels(ctx, w, h, (r, g, b, al) => {
        const L = luma(r, g, b)
        return [L + (r - L) * s, L + (g - L) * s, L + (b - L) * s, al]
      })
    }

export default function Tool() {
  return <ImageFxTool description='调整图片饱和度，0 为灰度，大于 1 更鲜艳。' controls={controls} process={process} />
}
