import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'

const controls: ImageFxToolProps['controls'] = [
  { key: 'amt', label: '光晕强度', type: 'range', def: '0.6', min: 0, max: 1, step: 0.05 },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const k = Number(v.amt) || 0.6
      const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h
      const tc = tmp.getContext('2d')!
      tc.filter = 'blur(12px) brightness(1.4)'; tc.drawImage(ctx.canvas, 0, 0); tc.filter = 'none'
      ctx.globalCompositeOperation = 'lighter'
      ctx.globalAlpha = k
      ctx.drawImage(tmp, 0, 0)
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
    }

export default function Tool() {
  return <ImageFxTool description='提取亮部并模糊叠加，生成梦幻光晕效果。' controls={controls} process={process} />
}
