import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const parseSet = (text: string) => {
  const items = text
    .split(/[\n,,、;；\s]+/)
    .map(item => item.trim())
    .filter(Boolean)
  return Array.from(new Set(items))
}

const asSet = (items: string[]) => `{${items.join(', ')}}`

export default function SetOperationsTool() {
  const [left, setLeft] = useState('1 2 3 4 5')
  const [right, setRight] = useState('4 5 6 7')
  const toast = useToast()

  const result = useMemo(() => {
    const a = parseSet(left)
    const b = parseSet(right)
    const setB = new Set(b)
    const setA = new Set(a)
    const union = Array.from(new Set([...a, ...b]))
    const intersection = a.filter(item => setB.has(item))
    const difference = a.filter(item => !setB.has(item))
    const symmetric = [...a.filter(item => !setB.has(item)), ...b.filter(item => !setA.has(item))]
    const onlyB = b.filter(item => !setA.has(item))
    const subsetAB = a.every(item => setB.has(item))
    const subsetBA = b.every(item => setA.has(item))
    const product = a.flatMap(x => b.map(y => `(${x}, ${y})`))
    return { a, b, union, intersection, difference, symmetric, onlyB, subsetAB, subsetBA, product }
  }, [left, right])

  const report = useMemo(() => {
    const lines = [
      `A = ${asSet(result.a)}   共 ${result.a.length} 个元素`,
      `B = ${asSet(result.b)}   共 ${result.b.length} 个元素`,
      '',
      `A ∪ B（并集，${result.union.length}）`,
      asSet(result.union),
      '',
      `A ∩ B（交集，${result.intersection.length}）`,
      asSet(result.intersection),
      '',
      `A − B（差集，${result.difference.length}）`,
      asSet(result.difference),
      '',
      `B − A（${result.onlyB.length}）`,
      asSet(result.onlyB),
      '',
      `A △ B（对称差，${result.symmetric.length}）`,
      asSet(result.symmetric),
      '',
      `子集关系`,
      `A ⊆ B：${result.subsetAB ? '成立' : '不成立'}`,
      `B ⊆ A：${result.subsetBA ? '成立' : '不成立'}`,
      `A ⊂ B（真子集）：${result.subsetAB && result.a.length < result.b.length ? '成立' : '不成立'}`,
      '',
      `笛卡尔积 A × B（${result.product.length} 项）`,
      result.product.join('  '),
    ]
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout title="集合运算" description="两行文本各代表一个集合，元素用空格、逗号或换行分隔；自动去重后求并集、交集、差集、对称差与笛卡尔积。">
      <Panel title="集合 A">
        <TextBox value={left} onChange={setLeft} rows={3} placeholder="1 2 3 4 5" />
        <div className="faint" style={{ marginTop: 6 }}>{result.a.length} 个元素（已去重）</div>
      </Panel>

      <Panel title="集合 B">
        <TextBox value={right} onChange={setRight} rows={3} placeholder="4 5 6 7" />
        <div className="faint" style={{ marginTop: 6 }}>{result.b.length} 个元素（已去重）</div>
      </Panel>

      <Panel
        title="结果"
        action={
          <Button
            onClick={() => {
              void copyText(report)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={report} rows={22} />
      </Panel>

      <Panel title="运算说明">
        <table className="data-table">
          <thead>
            <tr>
              <th>运算</th>
              <th>含义</th>
              <th>元素个数</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="mono">A ∪ B</td>
              <td>属于 A 或属于 B 的全部元素</td>
              <td className="mono">{result.union.length}</td>
            </tr>
            <tr>
              <td className="mono">A ∩ B</td>
              <td>同时属于两者的元素</td>
              <td className="mono">{result.intersection.length}</td>
            </tr>
            <tr>
              <td className="mono">A − B</td>
              <td>属于 A 但不属于 B</td>
              <td className="mono">{result.difference.length}</td>
            </tr>
            <tr>
              <td className="mono">A △ B</td>
              <td>只在其中一个集合里出现</td>
              <td className="mono">{result.symmetric.length}</td>
            </tr>
            <tr>
              <td className="mono">A × B</td>
              <td>所有有序对</td>
              <td className="mono">{result.product.length}</td>
            </tr>
          </tbody>
        </table>
      </Panel>
    </ToolLayout>
  )
}
