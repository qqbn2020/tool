import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'

const fields: CalcToolProps['fields'] = [
  { key: 'size', label: '字号(px)', def: '16' },
  { key: 'lh', label: '行高倍数', def: '1.5' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const sizeOk = v.size >= 16, lhOk = v.lh >= 1.5
      return { rows: [['字号', v.size + 'px'], ['字号达标(≥16px)', sizeOk ? '是' : '否'], ['行高', String(v.lh)], ['行高达标(≥1.5)', lhOk ? '是' : '否'], ['综合', sizeOk && lhOk ? '可读性良好' : '建议调整']], chips: [sizeOk && lhOk ? '达标' : '待改进'] }
    }

export default function Tool() {
  return <CalcTool description='检查文字字号与行高是否达标。' fields={fields} compute={compute} />
}
