import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
const COLORS: Record<string, string> = {
  '#FF0000': '红', '#00FF00': '绿', '#0000FF': '蓝', '#FFFF00': '黄', '#FF00FF': '品红', '#00FFFF': '青',
  '#000000': '黑', '#FFFFFF': '白', '#808080': '灰', '#FFA500': '橙', '#800080': '紫', '#A52A2A': '棕',
  '#FFC0CB': '粉红', '#008080': '青绿', '#000080': '藏青', '#7CFC00': '草绿', '#F5F5DC': '米色',
}
const compute: CalcToolProps['compute'] = (v, raw) => {
  const q = raw.hex.trim().toUpperCase()
  const direct = COLORS[q]
  if (direct) return { rows: [['输入', q], ['颜色名', direct]], chips: [direct] }
  const h = q.replace('#', '')
  const r = parseInt(h.slice(0,2),16) || 0, g = parseInt(h.slice(2,4),16) || 0, b = parseInt(h.slice(4,6),16) || 0
  const names = ['红','绿','蓝','黄','品红','青','黑','白','灰','橙','紫','棕','粉红']
  const refs = [[255,0,0],[0,255,0],[0,0,255],[255,255,0],[255,0,255],[0,255,255],[0,0,0],[255,255,255],[128,128,128],[255,165,0],[128,0,128],[165,42,42],[255,192,203]]
  let bi = 0, bd = Infinity
  refs.forEach((c, i) => { const d = (c[0]-r)**2 + (c[1]-g)**2 + (c[2]-b)**2; if (d < bd) { bd = d; bi = i } })
  return { rows: [['输入', q], ['RGB', r+','+g+','+b], ['最接近', names[bi]], ['色差', String(Math.round(Math.sqrt(bd)))]], chips: [names[bi]] }
}
export default function Tool() {
  const fields: CalcToolProps['fields'] = [{ key: 'hex', label: 'HEX 色值', def: '#FF4500' }]
  return <CalcTool description='由 HEX 色值查最接近的中文颜色名。' fields={fields} compute={compute} />
}