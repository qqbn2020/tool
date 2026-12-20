import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'
import { mapPixels } from '../../shared/runtime/imageLib'

const controls: ImageFxToolProps['controls'] = [
  { key: 'gap', label: '扫描线间隔', type: 'range', def: '3', min: 2, max: 12 },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const gap = Number(v.gap) || 3
      mapPixels(ctx, w, h, (r, g, b, al, x, y) => {
        const f = y % gap === 0 ? 0.5 : 1
        return [r * f, g * f, b * f, al]
      })
    }

export default function Tool() {
  return <ImageFxTool description='给图片添加 CRT 显示器扫描线效果。' controls={controls} process={process} />
}
