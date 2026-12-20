import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'

const controls: ImageFxToolProps['controls'] = [
  { key: 'offset', label: '错位像素', type: 'range', def: '8', min: 0, max: 40 },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const off = Number(v.offset) || 8
      const img = ctx.getImageData(0, 0, w, h)
      const d = img.data
      const src = new Uint8ClampedArray(d)
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4
        const xr = Math.max(0, x - off), xb = Math.min(w - 1, x + off)
        d[i] = src[(y * w + xr) * 4]
        d[i + 2] = src[(y * w + xb) * 4 + 2]
      }
      ctx.putImageData(img, 0, 0)
    }

export default function Tool() {
  return <ImageFxTool description='预览图层的红蓝通道错位抖动（故障风）效果。' controls={controls} process={process} />
}
