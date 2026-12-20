import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'av', label: '光圈 f 值', def: '2.8' },
  { key: 'tv', label: '快门(1/x 秒)', def: '125' },
  { key: 'iso', label: 'ISO', def: '100' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const ev = Math.log2(v.av * v.av / (1 / v.tv)) + Math.log2(v.iso / 100)
      return { rows: [['曝光值 EV(ISO100)', r(ev, 2)], ['等效 f/2.8 快门', `1/${Math.round(v.tv * v.iso / 100)}`], ['等效 ISO100 光圈', 'f/' + r(v.av / Math.sqrt(v.iso / 100), 2)], ['进光量档位', r(Math.log2(v.iso / 100), 2) + ' 档']], chips: [`EV ${r(ev, 1)}`] }
    }

export default function Tool() {
  return <CalcTool description='光圈、快门、ISO 之间的曝光当量换算。' fields={fields} compute={compute} />
}
