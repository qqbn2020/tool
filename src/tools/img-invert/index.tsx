import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'
import { mapPixels } from '../../shared/runtime/imageLib'

const controls: ImageFxToolProps['controls'] = []

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      mapPixels(ctx, w, h, (r, g, b, al) => [255 - r, 255 - g, 255 - b, al])
    }

export default function Tool() {
  return <ImageFxTool description='生成图片的负片反色效果。' controls={controls} process={process} />
}
