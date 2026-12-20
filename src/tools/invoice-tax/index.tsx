import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'amt', label: '金额', def: '1130', unit: '元' },
  { key: 'rate', label: '税率', def: '13', unit: '%' },
  { key: 'type', label: '金额类型', def: 'with', options: [{"value":"with","label":"含税价"},{"value":"without","label":"不含税价"}] },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      const R = v.rate / 100
      if (raw.type === 'with') {
        const net = v.amt / (1 + R), tax = v.amt - net
        return { rows: [['含税价', f2(v.amt)], ['不含税价', f2(net)], ['税额', f2(tax)]], chips: [`税额 ${f2(tax)}`] }
      }
      const tax = v.amt * R
      return { rows: [['不含税价', f2(v.amt)], ['税额', f2(tax)], ['含税价', f2(v.amt + tax)]], chips: [`含税 ${f2(v.amt + tax)}`] }
    }

export default function Tool() {
  return <CalcTool description='含税价与不含税价、增值税额互算。' fields={fields} compute={compute} />
}
