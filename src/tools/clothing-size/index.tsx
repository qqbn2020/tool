import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'

const fields: CalcToolProps['fields'] = [
  { key: 'size', label: '选择尺码', def: 'M', options: [{"value":"XS","label":"XS"},{"value":"S","label":"S"},{"value":"M","label":"M"},{"value":"L","label":"L"},{"value":"XL","label":"XL"}] },
]

const compute: CalcToolProps['compute'] = (_v, raw) => {
      const map = { XS: ['155/80A', '34', '0-2'], S: ['160/84A', '36', '4-6'], M: ['165/88A', '38', '8-10'], L: ['170/92A', '40', '12-14'], XL: ['175/96A', '42', '16-18'] }
      const x = map[raw.size] || map.M
      return { rows: [['国际码', raw.size], ['中国码', x[0]], ['欧码', x[1]], ['美码', x[2]]], chips: [raw.size + ' ≈ ' + x[0]] }
    }

export default function Tool() {
  return <CalcTool description='国际 S/M/L 与中国、欧码、美码对照。' fields={fields} compute={compute} />
}
