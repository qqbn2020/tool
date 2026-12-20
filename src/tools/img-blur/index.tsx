import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'

const controls: ImageFxToolProps['controls'] = [
  { key: 'r', label: '模糊半径（1 ~ 20）', type: 'range', def: '3', min: 1, max: 20 },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      ctx.filter = 'blur(' + (Number(v.r) || 3) + 'px)'
      const tmp = document.createElement('canvas')
      tmp.width = w; tmp.height = h
      const tc = tmp.getContext('2d')!
      tc.drawImage(ctx.canvas, 0, 0)
      ctx.filter = 'none'
      ctx.clearRect(0, 0, w, h)
      ctx.drawImage(tmp, 0, 0)
    }

export default function Tool() {
  return <ImageFxTool description='用方框模糊让图片变柔和。' controls={controls} process={process} />
}
