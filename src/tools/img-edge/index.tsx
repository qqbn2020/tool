import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'
import { convolve } from '../../shared/runtime/imageLib'

const controls: ImageFxToolProps['controls'] = []

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      convolve(ctx, w, h, [-1, 0, 1, -2, 0, 2, -1, 0, 1])
    }

export default function Tool() {
  return <ImageFxTool description='用 Sobel 算子检测图片边缘。' controls={controls} process={process} />
}
