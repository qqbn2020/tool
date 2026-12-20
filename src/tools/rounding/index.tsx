import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'

const fields: CalcToolProps['fields'] = [
  { key: 'x', label: '数值', def: '3.7' },
  { key: 'd', label: '保留小数位', def: '0' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const m = Math.pow(10, v.d)
      return {
        rows: [
          ['原值', String(v.x)],
          ['向下取整 floor', String(Math.floor(v.x))],
          ['向上取整 ceil', String(Math.ceil(v.x))],
          ['截断 trunc', String(Math.trunc(v.x))],
          ['四舍五入', String(Math.round(v.x * m) / m)],
          ['保留 ' + v.d + ' 位（toFixed）', v.x.toFixed(v.d)],
        ],
      }
    }

export default function Tool() {
  return <CalcTool description='对比向下、向上、四舍五入与截断的结果。' fields={fields} compute={compute} />
}
