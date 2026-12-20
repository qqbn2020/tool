import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'

const controls: ImageFxToolProps['controls'] = [
  { key: 'p', label: '留白比例（%）', type: 'range', def: '10', min: 0, max: 50 },
  { key: 'bg', label: '留白颜色', type: 'color', def: '#ffffff' },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const p = (Number(v.p) || 0) / 100
      const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h
      tmp.getContext('2d')!.drawImage(ctx.canvas, 0, 0)
      ctx.fillStyle = v.bg; ctx.fillRect(0, 0, w, h)
      const dw = w * (1 - 2 * p), dh = h * (1 - 2 * p)
      ctx.drawImage(tmp, w * p, h * p, dw, dh)
    }

export default function Tool() {
  return <ImageFxTool description='给图片四周添加留白，方便排版分享。' controls={controls} process={process} />
}
