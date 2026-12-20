import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'
import { luma } from '../../shared/runtime/imageLib'

const controls: ImageFxToolProps['controls'] = []

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const img = ctx.getImageData(0, 0, w, h)
      const d = img.data
      let sum = 0, sq = 0, count = 0
      const lum = (x, y) => {
        const i = (y * w + x) * 4
        return luma(d[i], d[i + 1], d[i + 2])
      }
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const v = -4 * lum(x, y) + lum(x - 1, y) + lum(x + 1, y) + lum(x, y - 1) + lum(x, y + 1)
        sum += v; sq += v * v; count++
      }
      const variance = count ? sq / count - (sum / count) ** 2 : 0
      const verdict = variance < 100 ? '偏模糊' : variance < 500 ? '一般' : '较清晰'
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, h - 60, w, 60)
      ctx.fillStyle = '#fff'; ctx.font = '18px sans-serif'
      ctx.fillText('清晰度评分（拉普拉斯方差）：' + variance.toFixed(0) + ' → ' + verdict, 12, h - 22)
    }

export default function Tool() {
  return <ImageFxTool description='用拉普拉斯方差估算图片清晰度，判断是否失焦模糊。' controls={controls} process={process} />
}
