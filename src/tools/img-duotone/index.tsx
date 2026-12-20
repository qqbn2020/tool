import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'
import { mapPixels, luma, hexToRgb } from '../../shared/runtime/imageLib'

const controls: ImageFxToolProps['controls'] = [
  { key: 'dark', label: '暗部颜色', type: 'color', def: '#1e3a8a' },
  { key: 'light', label: '亮部颜色', type: 'color', def: '#f59e0b' },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const [d0, d1, d2] = hexToRgb(v.dark)
      const [l0, l1, l2] = hexToRgb(v.light)
      mapPixels(ctx, w, h, (r, g, b, al) => {
        const t = luma(r, g, b) / 255
        return [d0 + (l0 - d0) * t, d1 + (l1 - d1) * t, d2 + (l2 - d2) * t, al]
      })
    }

export default function Tool() {
  return <ImageFxTool description='用两种颜色映射图片的暗部与亮部，生成双色调效果。' controls={controls} process={process} />
}
