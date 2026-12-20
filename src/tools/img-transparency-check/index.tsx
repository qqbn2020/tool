import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'

const controls: ImageFxToolProps['controls'] = []

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h
      tmp.getContext('2d')!.drawImage(ctx.canvas, 0, 0)
      const cell = 16
      ctx.clearRect(0, 0, w, h)
      for (let y = 0; y < h; y += cell) for (let x = 0; x < w; x += cell) {
        ctx.fillStyle = ((x / cell + y / cell) % 2 === 0) ? '#ddd' : '#fff'
        ctx.fillRect(x, y, cell, cell)
      }
      ctx.drawImage(tmp, 0, 0)
    }

export default function Tool() {
  return <ImageFxTool description='用在棋盘格背景上叠加图片的方式，检查透明通道。' controls={controls} process={process} />
}
