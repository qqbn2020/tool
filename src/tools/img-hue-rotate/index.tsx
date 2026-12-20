import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'

const controls: ImageFxToolProps['controls'] = [
  { key: 'deg', label: '旋转角度（0 ~ 360）', type: 'range', def: '60', min: 0, max: 360 },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const deg = Number(v.deg) || 0
      ctx.filter = 'hue-rotate(' + deg + 'deg)'
      const tmp = document.createElement('canvas')
      tmp.width = w; tmp.height = h
      tmp.getContext('2d')!.drawImage(ctx.canvas, 0, 0)
      ctx.filter = 'none'
      ctx.clearRect(0, 0, w, h)
      ctx.drawImage(tmp, 0, 0)
    }

export default function Tool() {
  return <ImageFxTool description='按角度旋转图片的整体色相。' controls={controls} process={process} />
}
