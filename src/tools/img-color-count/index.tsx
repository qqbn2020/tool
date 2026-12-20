import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'

const controls: ImageFxToolProps['controls'] = []

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const img = ctx.getImageData(0, 0, w, h)
      const d = img.data
      const seen = {}
      const step = 4
      let count = 0
      for (let i = 0; i < d.length; i += 4 * step) {
        const q = (d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)
        if (!seen[q]) { seen[q] = 1; count++ }
      }
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, h - 50, w, 50)
      ctx.fillStyle = '#fff'; ctx.font = '18px sans-serif'
      ctx.fillText('估算颜色数（量化后）：约 ' + count + ' 种', 12, h - 18)
    }

export default function Tool() {
  return <ImageFxTool description='统计图片中不同颜色的数量，并估算主要颜色。' controls={controls} process={process} />
}
