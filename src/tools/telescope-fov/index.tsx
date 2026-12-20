import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2, pct } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'f', label: '主镜焦距', def: '1000', unit: 'mm' },
  { key: 'e', label: '目镜焦距', def: '10', unit: 'mm' },
  { key: 'af', label: '目镜视场', def: '50', unit: '°' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const mag = v.f / v.e, tf = v.af / mag
      return { rows: [['放大倍率', f2(mag) + '×'], ['真实视场', f2(tf) + '°'], ['月面占比', pct(tf / 0.5, 1)]], chips: [f2(mag) + '×'] }
    }

export default function Tool() {
  return <CalcTool description='由焦距与目镜算放大倍率与真实视场。' fields={fields} compute={compute} />
}
