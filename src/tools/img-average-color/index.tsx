import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'

const controls: ImageFxToolProps['controls'] = []

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const img = ctx.getImageData(0, 0, w, h)
      const d = img.data
      let r = 0, g = 0, b = 0
      const n = w * h
      for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2] }
      r = n ? Math.round(r / n) : 0; g = n ? Math.round(g / n) : 0; b = n ? Math.round(b / n) : 0
      const hex = '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('')
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, h - 70, w, 70)
      ctx.fillStyle = hex; ctx.fillRect(10, h - 60, 50, 40)
      ctx.fillStyle = '#fff'; ctx.font = '18px sans-serif'
      ctx.fillText('平均色：rgb(' + r + ',' + g + ',' + b + ')  ' + hex, 72, h - 32)
    }

export default function Tool() {
  return <ImageFxTool description='计算整张图片的平均颜色，用色块与十六进制值显示。' controls={controls} process={process} />
}
