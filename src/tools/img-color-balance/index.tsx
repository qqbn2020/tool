import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'
import { mapPixels } from '../../shared/runtime/imageLib'

const controls: ImageFxToolProps['controls'] = [
  { key: 'rr', label: '红色偏移', type: 'range', def: '0', min: -100, max: 100 },
  { key: 'gg', label: '绿色偏移', type: 'range', def: '0', min: -100, max: 100 },
  { key: 'bb', label: '蓝色偏移', type: 'range', def: '0', min: -100, max: 100 },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const dr = Number(v.rr) || 0, dg = Number(v.gg) || 0, db = Number(v.bb) || 0
      mapPixels(ctx, w, h, (r, g, b, al) => [r + dr, g + dg, b + db, al])
    }

export default function Tool() {
  return <ImageFxTool description='分别调整红、绿、蓝三通道的明暗偏移。' controls={controls} process={process} />
}
