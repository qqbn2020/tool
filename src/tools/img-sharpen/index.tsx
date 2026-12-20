import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'
import { convolve } from '../../shared/runtime/imageLib'

const controls: ImageFxToolProps['controls'] = [
  { key: 'amt', label: '锐化强度（0 ~ 3）', type: 'range', def: '1', min: 0, max: 3, step: 0.1 },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const a = Number(v.amt) || 1
      convolve(ctx, w, h, [0, -a, 0, -a, 1 + 4 * a, -a, 0, -a, 0])
    }

export default function Tool() {
  return <ImageFxTool description='用卷积核锐化图片，增强边缘细节。' controls={controls} process={process} />
}
