import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
const hex2rgb = (h: string): [number, number, number] => {
  const s = h.replace('#', ''); const v = s.length === 3 ? s.split('').map((c) => c + c).join('') : s
  return [parseInt(v.slice(0,2),16) || 0, parseInt(v.slice(2,4),16) || 0, parseInt(v.slice(4,6),16) || 0]
}
const compute: CalcToolProps['compute'] = (v, raw) => {
  const [r, g, b] = hex2rgb(raw.hex)
  const lum = 0.299 * r + 0.587 * g + 0.114 * b
  const inv = (x: number) => Math.round(255 - x * 0.85)
  const dark = lum > 128 ? [inv(r), inv(g), inv(b)] : [r, g, b]
  const hex = '#' + dark.map((x) => Math.max(0, Math.min(255, x)).toString(16).padStart(2, '0')).join('')
  return { rows: [['原色', raw.hex], ['亮度', String(Math.round(lum))], ['推导深色', hex], ['建议', lum > 128 ? '原色偏亮，已反相' : '原色已较暗']], chips: [hex] }
}
export default function Tool() {
  const fields: CalcToolProps['fields'] = [{ key: 'hex', label: '浅色 HEX', def: '#FFFFFF' }]
  return <CalcTool description='由浅色配色推导对应的深色版本。' fields={fields} compute={compute} />
}