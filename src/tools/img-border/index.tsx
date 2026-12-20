import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'

const controls: ImageFxToolProps['controls'] = [
  { key: 'w', label: '边框宽度（像素）', type: 'range', def: '20', min: 1, max: 100 },
  { key: 'color', label: '边框颜色', type: 'color', def: '#ffffff' },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const b = Number(v.w) || 20
      ctx.save()
      ctx.strokeStyle = v.color
      ctx.lineWidth = b * 2
      ctx.strokeRect(b, b, w - b * 2, h - b * 2)
      ctx.restore()
    }

export default function Tool() {
  return <ImageFxTool description='给图片添加自定义颜色和宽度的边框。' controls={controls} process={process} />
}
