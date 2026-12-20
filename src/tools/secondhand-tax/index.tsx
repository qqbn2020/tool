import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'price', label: '成交价', def: '2000000', unit: '元' },
  { key: 'area', label: '建筑面积', def: '100', unit: '㎡' },
  { key: 'first', label: '是否首套', def: 'yes', options: [{"value":"yes","label":"首套"},{"value":"no","label":"二套"}] },
  { key: 'years', label: '满几年', def: '2', options: [{"value":"0","label":"不满2年"},{"value":"2","label":"满2年"},{"value":"5","label":"满5年"}] },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      const deed = v.price * (raw.first === 'yes' ? (v.area <= 90 ? 0.01 : 0.015) : 0.02)
      const vat = raw.years === '0' ? v.price / 1.05 * 0.05 : 0
      const iit = raw.years === '5' ? 0 : v.price * 0.01
      const total = deed + vat + iit
      return {
        rows: [
          ['契税', f2(deed)], ['增值税及附加', f2(vat)], ['个人所得税', f2(iit)],
          ['税费合计(买方+卖方)', f2(total)],
        ],
        chips: [`合计约 ${f2(total)}`],
        notes: '按常见政策粗略估算，各地税率与征收方式不同，实际以当地规定为准。',
      }
    }

export default function Tool() {
  return <CalcTool description='估算二手房交易契税、增值税与个税。' fields={fields} compute={compute} />
}
