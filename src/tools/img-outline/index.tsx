import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'
import { luma, hexToRgb } from '../../shared/runtime/imageLib'

const controls: ImageFxToolProps['controls'] = [
  { key: 'th', label: '阈值（0 ~ 255）', type: 'range', def: '128', min: 0, max: 255 },
  { key: 'color', label: '描边颜色', type: 'color', def: '#ffffff' },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const t = Number(v.th) || 128
      const [cr, cg, cb] = hexToRgb(v.color)
      const img = ctx.getImageData(0, 0, w, h)
      const d = img.data
      const edge = new Uint8Array(w * h)
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const i = (y * w + x) * 4
        const L = luma(d[i], d[i + 1], d[i + 2])
        const rx = luma(d[i + 4], d[i + 5], d[i + 6]) - L
        const ry = luma(d[i + w * 4], d[i + w * 4 + 1], d[i + w * 4 + 2]) - L
        if (Math.abs(rx) + Math.abs(ry) > t / 4) edge[y * w + x] = 1
      }
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        if (!edge[y * w + x]) continue
        const i = (y * w + x) * 4
        d[i] = cr; d[i + 1] = cg; d[i + 2] = cb
      }
      ctx.putImageData(img, 0, 0)
    }

export default function Tool() {
  return <ImageFxTool description='沿图片主体轮廓添加描边效果。' controls={controls} process={process} />
}
