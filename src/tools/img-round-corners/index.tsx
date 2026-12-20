import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'

const controls: ImageFxToolProps['controls'] = [
  { key: 'r', label: '圆角半径（像素）', type: 'range', def: '24', min: 0, max: 200 },
  { key: 'bg', label: '圆角外背景色', type: 'color', def: '#ffffff' },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const r = Number(v.r) || 0
      const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h
      tmp.getContext('2d')!.drawImage(ctx.canvas, 0, 0)
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = v.bg
      ctx.fillRect(0, 0, w, h)
      ctx.beginPath()
      ctx.moveTo(r, 0); ctx.lineTo(w - r, 0); ctx.quadraticCurveTo(w, 0, w, r)
      ctx.lineTo(w, h - r); ctx.quadraticCurveTo(w, h, w - r, h)
      ctx.lineTo(r, h); ctx.quadraticCurveTo(0, h, 0, h - r)
      ctx.lineTo(0, r); ctx.quadraticCurveTo(0, 0, r, 0)
      ctx.closePath(); ctx.clip()
      ctx.drawImage(tmp, 0, 0)
    }

export default function Tool() {
  return <ImageFxTool description='给图片四角添加圆角，可调节圆角半径。' controls={controls} process={process} />
}
