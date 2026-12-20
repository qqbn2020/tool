import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'
import { luma } from '../../shared/runtime/imageLib'

const controls: ImageFxToolProps['controls'] = []

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const img = ctx.getImageData(0, 0, w, h)
      const d = img.data
      let dark = 0, bright = 0
      const n = w * h
      for (let i = 0; i < d.length; i += 4) {
        const L = luma(d[i], d[i + 1], d[i + 2])
        if (L < 16) dark++
        if (L > 240) bright++
      }
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, h - 70, w, 70)
      ctx.fillStyle = '#fff'; ctx.font = '18px sans-serif'
      ctx.fillText('欠曝像素：' + (dark / n * 100).toFixed(1) + '%    过曝像素：' + (bright / n * 100).toFixed(1) + '%', 12, h - 38)
      ctx.fillText('提示：过曝 > 5% 或欠曝 > 10% 需留意', 12, h - 14)
    }

export default function Tool() {
  return <ImageFxTool description='分析图片过曝与欠曝像素比例，辅助判断曝光是否合理。' controls={controls} process={process} />
}
