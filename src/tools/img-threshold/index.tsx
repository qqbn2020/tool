import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'
import { mapPixels, luma } from '../../shared/runtime/imageLib'

const controls: ImageFxToolProps['controls'] = [
  { key: 't', label: '阈值（0 ~ 255）', type: 'range', def: '128', min: 0, max: 255 },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const t = Number(v.t) || 128
      mapPixels(ctx, w, h, (r, g, b, al) => { const x = luma(r, g, b) >= t ? 255 : 0; return [x, x, x, al] })
    }

export default function Tool() {
  return <ImageFxTool description='按阈值把图片转成纯黑白二值图。' controls={controls} process={process} />
}
