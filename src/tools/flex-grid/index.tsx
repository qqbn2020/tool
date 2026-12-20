import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Row {
  prop: string
  values: string
  note: string
}

const GROUPS: { group: string; rows: Row[] }[] = [
  {
    group: 'Flex 容器（display: flex）',
    rows: [
      { prop: 'flex-direction', values: 'row | row-reverse | column | column-reverse', note: '主轴方向，默认 row；移动端常见 column' },
      { prop: 'flex-wrap', values: 'nowrap | wrap | wrap-reverse', note: '默认 nowrap，会挤压子项；需要换行就写 wrap' },
      { prop: 'justify-content', values: 'flex-start | flex-end | center | space-between | space-around | space-evenly', note: '主轴对齐；between 首尾贴边，evenly 间距相等' },
      { prop: 'align-items', values: 'stretch | flex-start | flex-end | center | baseline', note: '交叉轴对齐，默认 stretch（撑满高度）' },
      { prop: 'align-content', values: 'stretch | flex-start | center | space-between | space-around', note: '多行时行与行之间的分布，单行不生效' },
      { prop: 'gap / row-gap / column-gap', values: '长度值', note: '推荐用 gap 代替 margin，避免首尾多余间距' },
      { prop: 'flex-flow', values: '<direction> <wrap>', note: '简写，如 row wrap' },
    ],
  },
  {
    group: 'Flex 项目（子元素）',
    rows: [
      { prop: 'flex-grow', values: '数字，默认 0', note: '剩余空间分配比例，1 表示参与平分' },
      { prop: 'flex-shrink', values: '数字，默认 1', note: '空间不足时收缩比例，设 0 可防止被压缩' },
      { prop: 'flex-basis', values: 'auto | 长度 | 0', note: '分配前的初始尺寸；flex: 1 等于 1 1 0%' },
      { prop: 'flex', values: 'none | auto | <grow> <shrink> <basis>', note: '最常用 flex: 1（等分）与 flex: none（不伸不缩）' },
      { prop: 'align-self', values: 'auto | flex-start | center | flex-end | stretch', note: '单独覆盖容器的 align-items' },
      { prop: 'order', values: '整数，默认 0', note: '数值越小越靠前，只改视觉顺序不改 DOM 顺序' },
    ],
  },
  {
    group: 'Grid 容器（display: grid）',
    rows: [
      { prop: 'grid-template-columns', values: '长度 / fr / auto / repeat() / minmax()', note: '列定义；自适应卡片常用 repeat(auto-fill, minmax(240px, 1fr))' },
      { prop: 'grid-template-rows', values: '同上', note: '行定义，配合 grid-auto-rows 处理多余行' },
      { prop: 'grid-template-areas', values: '字符串矩阵', note: '用名字排版，子项写 grid-area: header 之类' },
      { prop: 'gap / row-gap / column-gap', values: '长度值', note: '行列间距，替代旧 grid-gap' },
      { prop: 'justify-items / align-items', values: 'start | end | center | stretch', note: '单元格内子项的横 / 纵向对齐' },
      { prop: 'justify-content / align-content', values: 'start | end | center | space-between | space-around | stretch', note: '整个网格在容器内的分布（网格比容器小时才看得出）' },
      { prop: 'grid-auto-flow', values: 'row | column | dense', note: 'dense 会自动回填空洞，可能打乱视觉顺序' },
    ],
  },
  {
    group: 'Grid 项目（子元素）',
    rows: [
      { prop: 'grid-column / grid-row', values: '1 / 3、span 2、-1', note: '跨越轨道；grid-column: 1 / -1 表示整行宽' },
      { prop: 'grid-area', values: '名称 或 row-start / col-start / row-end / col-end', note: '与 grid-template-areas 搭配最直观' },
      { prop: 'justify-self / align-self', values: 'start | end | center | stretch', note: '单个子项在单元格内的对齐' },
      { prop: 'place-self / place-items', values: 'align justify', note: '简写，place-items: center 可一句话居中' },
      { prop: 'order', values: '整数', note: '与 Flex 类似，只影响排布顺序' },
      { prop: 'min-width: 0 / min-height: 0', values: '0', note: '网格或 Flex 子项被内容撑破时，设 0 才能正常收缩省略' },
    ],
  },
]

export default function FlexGridTool() {
  const [query, setQuery] = useState('')
  const toast = useToast()

  const groups = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    if (!keyword) return GROUPS
    return GROUPS.map((group) => ({
      group: group.group,
      rows: group.rows.filter((row) => row.prop.toLowerCase().includes(keyword) || row.values.toLowerCase().includes(keyword) || row.note.includes(keyword)),
    })).filter((group) => group.rows.length > 0)
  }, [query])

  const total = groups.reduce((acc, group) => acc + group.rows.length, 0)

  return (
    <ToolLayout title="Flex 与 Grid 速查" description="写布局时最常查的四组属性：取值、含义与踩坑点，点属性名即复制">
      <Panel
        title="搜索"
        action={
          <Button variant="ghost" onClick={() => setQuery('')}>
            清空
          </Button>
        }
      >
        <Field label="输入属性名、取值或说明关键词" hint="例如 align、repeat、space-between">
          <Input value={query} onChange={setQuery} placeholder="align / repeat / gap" ariaLabel="搜索属性" />
        </Field>
        <p className="faint" style={{ marginTop: 10 }}>
          命中 {total} 条。Flex 处理一维排列，Grid 处理二维网格；两者可以嵌套，不必二选一。
        </p>
      </Panel>

      {groups.map((group) => (
        <Panel key={group.group} title={group.group}>
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 220 }}>属性</th>
                <th style={{ width: 300 }}>常用取值</th>
                <th>说明</th>
              </tr>
            </thead>
            <tbody>
              {group.rows.map((row) => (
                <tr
                  key={`${group.group}-${row.prop}`}
                  style={{ cursor: 'pointer' }}
                  onClick={() => copyText(row.prop).then((ok) => toast(ok ? `已复制 ${row.prop}` : '复制失败', ok ? 'success' : 'error'))}
                  title="点击复制属性名"
                >
                  <td className="mono">{row.prop}</td>
                  <td className="mono faint" style={{ fontSize: 12.5 }}>{row.values}</td>
                  <td className="faint">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      ))}
      {groups.length === 0 && (
        <Panel title="结果">
          <p className="faint">没有匹配的属性，换个关键词试试。</p>
        </Panel>
      )}
    </ToolLayout>
  )
}
