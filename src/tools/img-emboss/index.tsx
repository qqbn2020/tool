import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'
import { convolve } from '../../shared/runtime/imageLib'

const controls: ImageFxToolProps['controls'] = []

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      convolve(ctx, w, h, [-2, -1, 0, -1, 1, 1, 0, 1, 2], 1, 128)
    }

export default function Tool() {
  return <ImageFxTool description='生成浮雕雕刻风格图片。' controls={controls} process={process} />
}
