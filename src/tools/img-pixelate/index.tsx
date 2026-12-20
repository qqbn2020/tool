import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'

const controls: ImageFxToolProps['controls'] = [
  { key: 'block', label: '像素块大小（2 ~ 40）', type: 'range', def: '10', min: 2, max: 40 },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const bs = Number(v.block) || 10
      const img = ctx.getImageData(0, 0, w, h)
      const d = img.data
      for (let y = 0; y < h; y += bs) {
        for (let x = 0; x < w; x += bs) {
          const i = (y * w + x) * 4
          const r = d[i], g = d[i + 1], b = d[i + 2]
          for (let dy = 0; dy < bs && y + dy < h; dy++) {
            for (let dx = 0; dx < bs && x + dx < w; dx++) {
              const j = ((y + dy) * w + x + dx) * 4
              d[j] = r; d[j + 1] = g; d[j + 2] = b
            }
          }
        }
      }
      ctx.putImageData(img, 0, 0)
    }

export default function Tool() {
  return <ImageFxTool description='把图片处理成像素化马赛克效果。' controls={controls} process={process} />
}
