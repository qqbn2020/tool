import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'
import { luma } from '../../shared/runtime/imageLib'

const controls: ImageFxToolProps['controls'] = [
  { key: 'dot', label: '网点间距', type: 'range', def: '8', min: 4, max: 20 },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const gap = Number(v.dot) || 8
      const img = ctx.getImageData(0, 0, w, h)
      const d = img.data
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#000'
      for (let y = 0; y < h; y += gap) for (let x = 0; x < w; x += gap) {
        const i = (y * w + x) * 4
        const L = luma(d[i], d[i + 1], d[i + 2]) / 255
        const radius = (1 - L) * gap * 0.6
        if (radius > 0.3) { ctx.beginPath(); ctx.arc(x + gap / 2, y + gap / 2, radius, 0, Math.PI * 2); ctx.fill() }
      }
    }

export default function Tool() {
  return <ImageFxTool description='用圆点大小表现明暗，生成印刷半调网点效果。' controls={controls} process={process} />
}
