import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r, f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'waist', label: '腰围', def: '80', unit: 'cm' },
  { key: 'h', label: '身高', def: '175', unit: 'cm' },
  { key: 'age', label: '年龄', def: '30' },
  { key: 'sex', label: '性别', def: 'm', options: [{"value":"m","label":"男"},{"value":"f","label":"女"}] },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      const whr = v.waist / v.h
      const bf = raw.sex === 'm' ? (whr - 0.4) * 100 : (whr - 0.35) * 110
      return { rows: [['腰高比 WHtR', r(whr, 3)], ['估算体脂率(近似)', f2(bf) + '%'], ['健康腰高比', '< 0.5'], ['风险提示', whr >= 0.5 ? '腹部肥胖风险' : '正常']], chips: [f2(bf) + '%'], notes: '用腰高比粗略估算，精确体脂需体脂秤或专业测量。' }
    }

export default function Tool() {
  return <CalcTool description='用腰围身高估算体脂率(美海军公式)。' fields={fields} compute={compute} />
}
