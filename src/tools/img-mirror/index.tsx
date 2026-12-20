import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'

const controls: ImageFxToolProps['controls'] = [
  { key: 'dir', label: '翻转方向', type: 'select', def: 'h', options: [{"value":"h","label":"水平镜像"},{"value":"v","label":"垂直镜像"}] },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const tmp = document.createElement('canvas')
      tmp.width = w; tmp.height = h
      tmp.getContext('2d')!.drawImage(ctx.canvas, 0, 0)
      ctx.save()
      ctx.clearRect(0, 0, w, h)
      if (v.dir === 'h') { ctx.translate(w, 0); ctx.scale(-1, 1) }
      else { ctx.translate(0, h); ctx.scale(1, -1) }
      ctx.drawImage(tmp, 0, 0)
      ctx.restore()
    }

export default function Tool() {
  return <ImageFxTool description='水平或垂直镜像翻转图片。' controls={controls} process={process} />
}
