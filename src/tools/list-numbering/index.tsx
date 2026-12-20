import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, TextBox, Segmented, Input } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Style = 'arabic' | 'paren' | 'chinese' | 'circle' | 'roman' | 'bullet' | 'dash' | 'checkbox' | 'md'

const roman = (n: number) => {
  const table: Array<[number, string]> = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]
  let out = ''
  let x = n
  for (const [v, s] of table) {
    while (x >= v) {
      out += s
      x -= v
    }
  }
  return out
}

const circles = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳'

const cn = (n: number) => {
  const d = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九']
  if (n <= 10) return n === 10 ? '十' : d[n]
  if (n < 20) return '十' + d[n - 10]
  if (n < 100) return d[Math.floor(n / 10)] + '十' + (n % 10 === 0 ? '' : d[n % 10])
  return String(n)
}

export default function ListNumberingTool() {
  const [text, setText] = useState('需求梳理\n接口设计\n前端开发\n联调测试\n上线发布')
  const [style, setStyle] = useState<Style>('arabic')
  const [start, setStart] = useState('1')
  const [skipEmpty, setSkipEmpty] = useState<'skip' | 'keep'>('skip')
  const toast = useToast()

  const output = useMemo(() => {
    const begin = Math.max(0, Math.round(Number(start)) || 1)
    let n = begin
    return text
      .split('\n')
      .map(line => {
        const t = line.trim()
        if (t === '') return skipEmpty === 'skip' ? null : line
        const idx = n - 1
        let prefix = ''
        if (style === 'arabic') prefix = `${n}. `
        else if (style === 'paren') prefix = `${n}) `
        else if (style === 'chinese') prefix = `${cn(n)}、`
        else if (style === 'circle') prefix = `${circles[idx] ?? `${n}.`} `
        else if (style === 'roman') prefix = `${roman(n)}. `
        else if (style === 'bullet') prefix = '• '
        else if (style === 'dash') prefix = '- '
        else if (style === 'checkbox') prefix = '- [ ] '
        else prefix = `${n}. `
        n += 1
        return prefix + t
      })
      .filter((l): l is string => l !== null)
      .join('\n')
  }, [text, style, start, skipEmpty])

  const count = useMemo(() => text.split('\n').filter(l => l.trim() !== '').length, [text])

  return (
    <ToolLayout
      title="文本转列表"
      description="给每行文字批量加序号、中文序号、圆圈数字、罗马数字或任务清单勾选框。"
    >
      <Panel title="样式">
        <Segmented
          value={style}
          onChange={value => setStyle(value as Style)}
          options={[
            { value: 'arabic', label: '1.' },
            { value: 'paren', label: '1)' },
            { value: 'chinese', label: '一、' },
            { value: 'circle', label: '①' },
            { value: 'roman', label: 'I.' },
            { value: 'bullet', label: '•' },
            { value: 'checkbox', label: '- [ ]' },
          ]}
        />
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="起始序号">
            <Input value={start} onChange={setStart} type="number" min={0} step={1} ariaLabel="起始序号" />
          </Field>
          <Field label="空行处理">
            <Segmented
              value={skipEmpty}
              onChange={value => setSkipEmpty(value as 'skip' | 'keep')}
              options={[
                { value: 'skip', label: '过滤空行' },
                { value: 'keep', label: '保留空行' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      <Panel title="输入">
        <Field label={`每行一条（共 ${count} 条）`}>
          <TextBox value={text} onChange={setText} rows={8} placeholder="第一项" />
        </Field>
      </Panel>

      <Panel
        title="结果"
        action={
          <Button
            onClick={() => {
              void copyText(output)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={output} rows={12} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>序号样式按中文公文习惯排列：一、二、三 后面用顿号，(一) 用于二级，1. 用于三级。</li>
          <li>圆圈数字只有 1–20，超过会自动回退成阿拉伯数字。</li>
          <li>任务清单「- [ ]」是 GitHub Markdown 的勾选框语法，可直接贴进 issue。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
