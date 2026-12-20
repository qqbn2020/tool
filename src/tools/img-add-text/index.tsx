import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'

const controls: ImageFxToolProps['controls'] = [
  { key: 'text', label: '文字内容', type: 'text', def: 'ToolHub' },
  { key: 'size', label: '字号', type: 'range', def: '48', min: 10, max: 200 },
  { key: 'color', label: '文字颜色', type: 'color', def: '#ffffff' },
  { key: 'pos', label: '位置', type: 'select', def: 'br', options: [{"value":"tl","label":"左上"},{"value":"tc","label":"中上"},{"value":"tr","label":"右上"},{"value":"bl","label":"左下"},{"value":"bc","label":"中下"},{"value":"br","label":"右下"},{"value":"c","label":"居中"}] },
]

const process: ImageFxToolProps['process'] = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => {
      const size = Number(v.size) || 48
      ctx.font = 'bold ' + size + 'px sans-serif'
      ctx.fillStyle = v.color
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'
      ctx.lineWidth = 3
      ctx.textBaseline = 'middle'
      const text = v.text
      const tw = ctx.measureText(text).width
      let x = w / 2 - tw / 2, y = h / 2
      const pad = 20
      if (v.pos === 'tl') { x = pad; y = pad + size / 2 }
      else if (v.pos === 'tc') { x = w / 2 - tw / 2; y = pad + size / 2 }
      else if (v.pos === 'tr') { x = w - tw - pad; y = pad + size / 2 }
      else if (v.pos === 'bl') { x = pad; y = h - pad - size / 2 }
      else if (v.pos === 'bc') { x = w / 2 - tw / 2; y = h - pad - size / 2 }
      else if (v.pos === 'br') { x = w - tw - pad; y = h - pad - size / 2 }
      ctx.strokeText(text, x, y); ctx.fillText(text, x, y)
    }

export default function Tool() {
  return <ImageFxTool description='在图片上叠加自定义文字，可设置位置、大小与颜色。' controls={controls} process={process} />
}
