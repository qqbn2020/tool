import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'

const controls: ImageFxToolProps['controls'] = [
  { key: 'deg', label: '旋转角度', type: 'select', def: '90', options: [{"value":"90","label":"90°"},{"value":"180","label":"180°"},{"value":"270","label":"270°"}] },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const deg = Number(v.deg) || 90
      const tmp = document.createElement('canvas')
      tmp.width = w; tmp.height = h
      tmp.getContext('2d')!.drawImage(ctx.canvas, 0, 0)
      ctx.clearRect(0, 0, w, h)
      ctx.save()
      ctx.translate(w / 2, h / 2)
      ctx.rotate(deg * Math.PI / 180)
      if (deg === 90 || deg === 270) { ctx.drawImage(tmp, -h / 2, -w / 2, h, w) }
      else ctx.drawImage(tmp, -w / 2, -h / 2)
      ctx.restore()
    }

export default function Tool() {
  return <ImageFxTool description='按 90 度整数倍旋转图片。' controls={controls} process={process} />
}
