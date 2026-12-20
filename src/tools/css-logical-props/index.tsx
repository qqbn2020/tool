import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Input } from '../../shared/components/Controls'

const ROWS: Array<[string, string, string, string]> = [
  ['margin-top', 'margin-block-start', 'margin-block-end', '上下外边距'],
  ['margin-left', 'margin-inline-start', 'margin-inline-end', '左右外边距'],
  ['padding-top', 'padding-block-start', 'padding-block-end', '上下内边距'],
  ['padding-left', 'padding-inline-start', 'padding-inline-end', '左右内边距'],
  ['border-top-width', 'border-block-start-width', 'border-block-end-width', '上下边框宽'],
  ['border-left-color', 'border-inline-start-color', 'border-inline-end-color', '左右边框颜色'],
  ['top', 'inset-block-start', 'inset-block-end', '定位偏移'],
  ['left', 'inset-inline-start', 'inset-inline-end', '定位偏移'],
  ['width', 'inline-size', 'inline-size', '行内轴尺寸'],
  ['height', 'block-size', 'block-size', '块轴尺寸'],
  ['min-width', 'min-inline-size', 'min-inline-size', '最小行内尺寸'],
  ['max-height', 'max-block-size', 'max-block-size', '最大块轴尺寸'],
  ['border-top-left-radius', 'border-start-start-radius', 'border-start-start-radius', '四角圆角需按轴拆解'],
  ['border-top-right-radius', 'border-start-end-radius', 'border-start-end-radius', '四角圆角需按轴拆解'],
  ['border-bottom-left-radius', 'border-end-start-radius', 'border-end-start-radius', '四角圆角需按轴拆解'],
  ['border-bottom-right-radius', 'border-end-end-radius', 'border-end-end-radius', '四角圆角需按轴拆解'],
  ['text-align: left', 'text-align: start', 'text-align: end', '文本对齐随书写方向'],
  ['float: left', 'float: inline-start', 'float: inline-end', '浮动随书写方向'],
  ['clear: left', 'clear: inline-start', 'clear: inline-end', '清除浮动'],
  ['overflow-x', 'overflow-inline', 'overflow-inline', '行内方向溢出'],
  ['resize: horizontal', 'resize: inline', 'resize: inline', '可调整大小的方向'],
  ['border-left', 'border-inline-start', 'border-inline-end', '边框简写'],
]

export default function CssLogicalPropsTool() {
  const [query, setQuery] = useState('')

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return ROWS
    return ROWS.filter(row => row.some(cell => cell.toLowerCase().includes(q)))
  }, [query])

  return (
    <ToolLayout
      title="CSS 逻辑属性对照"
      description="物理属性（left / right / top / bottom）在多语言与竖排书写下会失效，逻辑属性用 inline-start、block-end 表达语义方向。下表的「起始」列即物理 left / top 对应的逻辑写法。"
    >
      <Panel title="搜索" action={<span className="faint">共 {rows.length} 条</span>}>
        <Input value={query} onChange={setQuery} placeholder="如 margin、radius、inset" ariaLabel="搜索 CSS 属性" />
      </Panel>

      <Panel title="对照表">
        <table className="data-table">
          <thead>
            <tr>
              <th>物理属性</th>
              <th>逻辑属性（起始）</th>
              <th>逻辑属性（结束）</th>
              <th>说明</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(row => (
              <tr key={row[0]}>
                <td className="mono">{row[0]}</td>
                <td className="mono">{row[1]}</td>
                <td className="mono">{row[2]}</td>
                <td className="faint">{row[3]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="要点">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>`inline` 指文字排布方向（横排是从左到右，竖排是自上而下），`block` 是行的堆叠方向。</li>
          <li>阿拉伯语、希伯来语等 RTL 语言下，`margin-inline-start` 会自动变成右侧，不用写两套样式。</li>
          <li>`inset` 简写可一次覆盖四边：`inset: 0`、`inset-block: 8px`。</li>
          <li>圆角用 `border-start-start-radius` 这类双轴名字：第一个词是块轴，第二个是行内轴。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
