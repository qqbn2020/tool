import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'diag', label: '对角线', def: '27', unit: '英寸' },
  { key: 'ratio', label: '宽高比', def: '16', options: [{"value":"16","label":"16:9"},{"value":"4","label":"4:3"},{"value":"21","label":"21:9"}] },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      const hRatio = raw.ratio === '16' ? 9 / 16 : raw.ratio === '4' ? 3 / 4 : 9 / 21
      const cm = v.diag * 2.54
      const w = cm / Math.sqrt(1 + hRatio * hRatio)
      const h = w * hRatio
      return { rows: [['宽度', f2(w) + ' cm'], ['高度', f2(h) + ' cm'], ['面积', f2(w * h / 100) + ' dm²'], ['像素密度(1920宽)', f2(1920 / (w / 2.54)) + ' PPI']], chips: [f2(w) + '×' + f2(h) + ' cm'] }
    }

export default function Tool() {
  return <CalcTool description='由对角线尺寸与比例算屏幕长宽与面积。' fields={fields} compute={compute} />
}
