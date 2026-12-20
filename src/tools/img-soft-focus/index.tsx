import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'

const controls: ImageFxToolProps['controls'] = [
  { key: 'amt', label: '柔焦强度（0 ~ 1）', type: 'range', def: '0.5', min: 0, max: 1, step: 0.05 },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const k = Number(v.amt) || 0.5
      const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h
      const tc = tmp.getContext('2d')!
      tc.filter = 'blur(8px)'; tc.drawImage(ctx.canvas, 0, 0); tc.filter = 'none'
      const blur = tc.getImageData(0, 0, w, h)
      const img = ctx.getImageData(0, 0, w, h)
      const d = img.data, bd = blur.data
      for (let i = 0; i < d.length; i += 4) {
        d[i] = d[i] * (1 - k) + bd[i] * k
        d[i + 1] = d[i + 1] * (1 - k) + bd[i + 1] * k
        d[i + 2] = d[i + 2] * (1 - k) + bd[i + 2] * k
      }
      ctx.putImageData(img, 0, 0)
    }

export default function Tool() {
  return <ImageFxTool description='混合模糊与原图，产生柔和朦胧的柔焦效果。' controls={controls} process={process} />
}
