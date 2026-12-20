import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'

const controls: ImageFxToolProps['controls'] = [
  { key: 'amt', label: '故障强度', type: 'range', def: '20', min: 1, max: 60 },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const a = Number(v.amt) || 20
      const img = ctx.getImageData(0, 0, w, h)
      const d = img.data
      const src = new Uint8ClampedArray(d)
      for (let y = 0; y < h; y++) {
        const band = Math.floor(y / 12)
        const shift = (Math.sin(band * 3.7) * a) | 0
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4
          const xr = Math.max(0, Math.min(w - 1, x - shift))
          const xb = Math.max(0, Math.min(w - 1, x + shift))
          d[i] = src[(y * w + xr) * 4]
          d[i + 2] = src[(y * w + xb) * 4 + 2]
          if (y % 4 === 0) { d[i] *= 0.7; d[i + 1] *= 0.7; d[i + 2] *= 0.7 }
        }
      }
      ctx.putImageData(img, 0, 0)
    }

export default function Tool() {
  return <ImageFxTool description='生成 RGB 错位、扫描线风的故障艺术效果。' controls={controls} process={process} />
}
