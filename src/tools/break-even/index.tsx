import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r, f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'fixed', label: '固定成本', def: '10000', unit: '元' },
  { key: 'price', label: '单价', def: '50', unit: '元' },
  { key: 'vc', label: '单位变动成本', def: '30', unit: '元' },
  { key: 'target', label: '目标利润', def: '5000', unit: '元' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const cm = v.price - v.vc
      if (cm <= 0) return { rows: [['错误', '单价须大于单位变动成本']], notes: '' }
      return {
        rows: [
          ['单位贡献毛利', f2(cm)],
          ['保本销量', r(Math.ceil(v.fixed / cm), 0) + ' 件'],
          ['目标利润销量', r(Math.ceil((v.fixed + v.target) / cm), 0) + ' 件'],
          ['保本销售额', f2(Math.ceil(v.fixed / cm) * v.price)],
        ],
        chips: [`保本 ${Math.ceil(v.fixed / cm)} 件`],
      }
    }

export default function Tool() {
  return <CalcTool description='计算保本销量与目标利润所需销量。' fields={fields} compute={compute} />
}
