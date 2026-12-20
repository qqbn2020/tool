import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'
import { histogram } from '../../shared/runtime/imageLib'

const controls: ImageFxToolProps['controls'] = []

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const hist = histogram(ctx, w, h)
      const ph = Math.min(160, Math.floor(h * 0.3))
      const panel = document.createElement('canvas'); panel.width = w; panel.height = h
      const pc = panel.getContext('2d')!
      pc.drawImage(ctx.canvas, 0, 0)
      const top = h - ph
      pc.fillStyle = 'rgba(0,0,0,0.75)'; pc.fillRect(0, top, w, ph)
      const colors = ['#ef4444', '#22c55e', '#3b82f6']
      const channels = [hist.red, hist.green, hist.blue]
      const max = Math.max(1, ...channels.flat())
      channels.forEach((arr, ci) => {
        pc.fillStyle = colors[ci]; pc.globalAlpha = 0.6
        const bw = w / 256
        for (let i = 0; i < 256; i++) {
          const bh = (arr[i] / max) * (ph - 10)
          pc.fillRect(i * bw, h - bh, Math.ceil(bw), bh)
        }
      })
      pc.globalAlpha = 1
      ctx.clearRect(0, 0, w, h); ctx.drawImage(panel, 0, 0)
    }

export default function Tool() {
  return <ImageFxTool description='在图片下方叠加深色面板，展示 RGB 三通道直方图分布。' controls={controls} process={process} />
}
