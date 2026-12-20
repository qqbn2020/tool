import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'
import { mapPixels, luma } from '../../shared/runtime/imageLib'

const controls: ImageFxToolProps['controls'] = []

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      mapPixels(ctx, w, h, (r, g, b, al) => { const L = luma(r, g, b); return [L, L, L, al] })
    }

export default function Tool() {
  return <ImageFxTool description='把彩色图片转换为灰度黑白效果。' controls={controls} process={process} />
}
