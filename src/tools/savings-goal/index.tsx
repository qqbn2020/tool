import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r, f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'goal', label: '目标金额', def: '100000', unit: '元' },
  { key: 'have', label: '现有存款', def: '20000', unit: '元' },
  { key: 'monthly', label: '每月存款', def: '2000', unit: '元' },
  { key: 'rate', label: '年化收益率', def: '2', unit: '%' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const need = Math.max(0, v.goal - v.have), mr = v.rate / 100 / 12
      let bal = v.have, months = 0
      while (bal < v.goal && months < 1200 && v.monthly > 0) { bal = bal * (1 + mr) + v.monthly; months++ }
      const noInterest = v.monthly > 0 ? Math.ceil(need / v.monthly) : 0
      return {
        rows: [
          ['还需储蓄', f2(need)],
          ['不考虑收益所需月数', String(noInterest)],
          ['考虑收益所需月数', v.monthly > 0 ? String(months) : '无法达成'],
          ['预计达成时间', v.monthly > 0 ? r(months / 12, 1) + ' 年' : '—'],
        ],
        chips: [`约 ${r(months / 12, 1)} 年`],
      }
    }

export default function Tool() {
  return <CalcTool description='计算达成储蓄目标所需时间或每月存款。' fields={fields} compute={compute} />
}
