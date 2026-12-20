import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

export default function CssContainerQueryTool() {
  const [name, setName] = useState('card')
  const [type, setType] = useState('inline-size')
  const [mode, setMode] = useState<'min-width' | 'range' | 'height'>('min-width')
  const [minWidth, setMinWidth] = useState('480')
  const [maxWidth, setMaxWidth] = useState('800')
  const [minHeight, setMinHeight] = useState('320')
  const [columns, setColumns] = useState('2')
  const toast = useToast()

  const css = useMemo(() => {
    const safeName = name.trim().replace(/[^a-zA-Z0-9-_]/g, '') || 'card'
    const lines: string[] = []
    lines.push(`.${safeName}-container {`)
    lines.push(`  container-type: ${type};`)
    lines.push(`  container-name: ${safeName};`)
    lines.push('}')
    lines.push('')
    if (mode === 'min-width') {
      lines.push(`@container ${safeName} (min-width: ${minWidth || 0}px) {`)
      lines.push(`  .${safeName} {`)
      lines.push('    display: grid;')
      lines.push(`    grid-template-columns: repeat(${columns || 2}, minmax(0, 1fr));`)
      lines.push('  }')
      lines.push('}')
    } else if (mode === 'range') {
      lines.push(`@container ${safeName} (${minWidth || 0}px <= width <= ${maxWidth || 800}px) {`)
      lines.push(`  .${safeName} {`)
      lines.push('    display: grid;')
      lines.push(`    grid-template-columns: repeat(${columns || 2}, minmax(0, 1fr));`)
      lines.push('  }')
      lines.push('}')
    } else {
      lines.push(`@container ${safeName} (min-height: ${minHeight || 0}px) {`)
      lines.push(`  .${safeName} {`)
      lines.push('    display: flex;')
      lines.push('    flex-direction: column;')
      lines.push('  }')
      lines.push('}')
    }
    lines.push('')
    lines.push('/* 不支持容器查询时的兜底 */')
    lines.push('@supports not (container-type: inline-size) {')
    lines.push(`  .${safeName} {`)
    lines.push('    display: block;')
    lines.push('  }')
    lines.push('}')
    return lines.join('\n')
  }, [name, type, mode, minWidth, maxWidth, minHeight, columns])

  const html = useMemo(() => {
    const safeName = name.trim().replace(/[^a-zA-Z0-9-_]/g, '') || 'card'
    return [
      `<div class="${safeName}-container">`,
      `  <div class="${safeName}">`,
      '    <article>卡片一</article>',
      '    <article>卡片二</article>',
      '  </div>',
      '</div>',
    ].join('\n')
  }, [name])

  return (
    <ToolLayout title="容器查询生成器" description="容器查询按父容器宽度而不是视口宽度切换布局，生成 container-type 声明与 @container 规则即可用。">
      <Panel title="参数">
        <div className="grid2">
          <Field label="容器名" hint="只保留字母、数字、连字符与下划线">
            <Input value={name} onChange={setName} placeholder="card" />
          </Field>
          <Field label="container-type">
            <Select
              value={type}
              onChange={setType}
              options={[
                { value: 'inline-size', label: 'inline-size（按宽度查询）' },
                { value: 'size', label: 'size（宽高都可查询）' },
                { value: 'normal', label: 'normal（仅命名）' },
              ]}
            />
          </Field>
        </div>
        <Field label="查询方式">
          <Segmented
            value={mode}
            onChange={value => setMode(value as 'min-width' | 'range' | 'height')}
            options={[
              { value: 'min-width', label: 'min-width' },
              { value: 'range', label: '区间' },
              { value: 'height', label: 'min-height' },
            ]}
          />
        </Field>
        {mode === 'height' ? (
          <Field label="最小高度 (px)">
            <Input value={minHeight} onChange={setMinHeight} type="number" min={0} step={10} />
          </Field>
        ) : (
          <div className="grid2">
            <Field label={mode === 'range' ? '区间下限 (px)' : '触发宽度 (px)'}>
              <Input value={minWidth} onChange={setMinWidth} type="number" min={0} step={10} />
            </Field>
            {mode === 'range' && (
              <Field label="区间上限 (px)">
                <Input value={maxWidth} onChange={setMaxWidth} type="number" min={0} step={10} />
              </Field>
            )}
            <Field label="命中后列数">
              <Input value={columns} onChange={setColumns} type="number" min={1} max={6} step={1} />
            </Field>
          </div>
        )}
      </Panel>

      <Panel
        title="CSS"
        action={
          <Button
            onClick={() => {
              void copyText(css)
              toast('已复制 CSS', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={css} rows={18} />
      </Panel>

      <Panel title="配套 HTML">
        <ResultBox value={html} rows={7} />
      </Panel>
    </ToolLayout>
  )
}
