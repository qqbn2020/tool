import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'

const controls: ImageFxToolProps['controls'] = [
  { key: 'pad', label: '内边距', type: 'range', def: '40', min: 0, max: 120 },
  { key: 'bg', label: '背景色', type: 'color', def: '#1e293b' },
  { key: 'r', label: '圆角', type: 'range', def: '16', min: 0, max: 60 },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h
      tmp.getContext('2d')!.drawImage(ctx.canvas, 0, 0)
      ctx.fillStyle = v.bg; ctx.fillRect(0, 0, w, h)
      ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 30
      ctx.fillStyle = '#fff'
      const roundRect = (x, y, ww, hh, r) => {
        ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + ww, y, x + ww, y + hh, r)
        ctx.arcTo(x + ww, y + hh, x, y + hh, r); ctx.arcTo(x, y + hh, x, y, r)
        ctx.arcTo(x, y, x + ww, y, r); ctx.closePath()
      }
      roundRect(0, 0, w, h, Number(v.r) || 16); ctx.fill(); ctx.shadowBlur = 0
      ctx.drawImage(tmp, 0, 0)
    }

export default function Tool() {
  return <ImageFxTool description='给截图添加圆角、阴影和背景，适合分享展示。' controls={controls} process={process} />
}
