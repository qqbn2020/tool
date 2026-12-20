import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'

const controls: ImageFxToolProps['controls'] = []

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const img = ctx.getImageData(0, 0, w, h)
      const d = img.data
      const buckets = {}
      for (let i = 0; i < d.length; i += 4 * 8) {
        const key = (d[i] >> 5) + '-' + (d[i + 1] >> 5) + '-' + (d[i + 2] >> 5)
        if (!buckets[key]) buckets[key] = [0, 0, 0, 0]
        buckets[key][0] += d[i]; buckets[key][1] += d[i + 1]; buckets[key][2] += d[i + 2]; buckets[key][3]++
      }
      const top = (Object.values(buckets) as any[]).sort((a, b) => b[3] - a[3]).slice(0, 8)
      const ph = 60
      ctx.fillStyle = 'rgba(0,0,0,0.85)'; ctx.fillRect(0, h - ph, w, ph)
      const bw = w / Math.max(1, top.length)
      top.forEach((c, i) => {
        ctx.fillStyle = 'rgb(' + Math.round(c[0] / c[3]) + ',' + Math.round(c[1] / c[3]) + ',' + Math.round(c[2] / c[3]) + ')'
        ctx.fillRect(i * bw, h - ph, bw, ph - 16)
      })
      ctx.fillStyle = '#fff'; ctx.font = '13px sans-serif'; ctx.fillText('提取的主色调（前 8 色）', 8, h - 4)
    }

export default function Tool() {
  return <ImageFxTool description='在图片底部显示量化后的主要色板。' controls={controls} process={process} />
}
