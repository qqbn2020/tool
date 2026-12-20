import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Mode = 'auto-fit' | 'auto-fill' | 'fixed' | 'sidebar'

export default function GridGenTool() {
  const [mode, setMode] = useState<Mode>('auto-fit')
  const [minWidth, setMinWidth] = useState('220')
  const [gap, setGap] = useState('16')
  const [columns, setColumns] = useState('3')
  const [items, setItems] = useState('6')
  const [aside, setAside] = useState('280')
  const toast = useToast()

  const out = useMemo(() => {
    const g = Number(gap) || 0
    const count = Math.max(1, Math.min(12, Number(columns) || 3))
    const template =
      mode === 'auto-fit' || mode === 'auto-fill'
        ? `repeat(${mode}, minmax(${Number(minWidth) || 220}px, 1fr))`
        : mode === 'fixed'
          ? `repeat(${count}, minmax(0, 1fr))`
          : `${Number(aside) || 280}px minmax(0, 1fr)`
    return {
      template,
      css: `.grid {
  display: grid;
  grid-template-columns: ${template};
  gap: ${g}px;
  align-items: start;
}

.grid > * { min-width: 0; }`,
      responsive: `.grid {
  display: grid;
  grid-template-columns: repeat(1, minmax(0, 1fr));
  gap: ${Math.max(8, g - 4)}px;
}

@media (min-width: 640px) {
  .grid { grid-template-columns: repeat(${mode === 'fixed' ? Math.min(2, count) : 2}, minmax(0, 1fr)); }
}

@media (min-width: 1024px) {
  .grid { grid-template-columns: ${template}; }
}`,
    }
  }, [mode, minWidth, gap, columns, aside])

  const itemCount = Math.max(1, Math.min(24, Number(items) || 6))

  return (
    <ToolLayout title="CSS Grid 生成器" description="auto-fit + minmax 是最省心的响应式栅格：容器多宽都自动排列，不用写断点">
      <Panel
        title="布局"
        action={
          <Segmented
            value={mode}
            onChange={(value) => setMode(value as Mode)}
            options={[
              { value: 'auto-fit', label: 'auto-fit' },
              { value: 'auto-fill', label: 'auto-fill' },
              { value: 'fixed', label: '固定列数' },
              { value: 'sidebar', label: '侧栏 + 主区' },
            ]}
          />
        }
      >
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          {(mode === 'auto-fit' || mode === 'auto-fill') && (
            <Field label="最小列宽（px）" inline>
              <Input value={minWidth} onChange={setMinWidth} type="number" min={80} step={20} ariaLabel="最小列宽" />
            </Field>
          )}
          {mode === 'fixed' && (
            <Field label="列数" inline>
              <Input value={columns} onChange={setColumns} type="number" min={1} max={12} ariaLabel="列数" />
            </Field>
          )}
          {mode === 'sidebar' && (
            <Field label="侧栏宽度（px）" inline>
              <Input value={aside} onChange={setAside} type="number" min={120} step={20} ariaLabel="侧栏宽度" />
            </Field>
          )}
          <Field label="间距（px）" inline>
            <Input value={gap} onChange={setGap} type="number" min={0} step={4} ariaLabel="间距" />
          </Field>
          <Field label="预览块数" inline>
            <Input value={items} onChange={setItems} type="number" min={1} max={24} ariaLabel="块数" />
          </Field>
        </div>
      </Panel>

      <Panel title="预览">
        <div style={{ padding: 16, background: '#f1f5f9', borderRadius: 'var(--radius-md)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: out.template, gap: `${Number(gap) || 0}px` }}>
            {Array.from({ length: itemCount }, (_, index) => (
              <div
                key={index}
                style={{
                  background: '#fff',
                  border: '1px solid #cbd5e1',
                  borderRadius: 10,
                  padding: '18px 10px',
                  textAlign: 'center',
                  color: '#475569',
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                {index + 1}
              </div>
            ))}
          </div>
        </div>
      </Panel>

      <Panel
        title="代码"
        action={<Button variant="ghost" onClick={() => copyText(out.css).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>复制</Button>}
      >
        <ResultBox value={out.css} rows={10} />
      </Panel>

      <Panel title="带断点的版本">
        <ResultBox value={out.responsive} rows={14} />
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          <code className="mono">auto-fit</code> 会把空轨道折叠掉、卡片撑满；<code className="mono">auto-fill</code> 保留空轨道、
          卡片维持最小宽度。子元素加 <code className="mono">min-width: 0</code> 可以避免长英文 / 代码撑破格子。
        </p>
      </Panel>
    </ToolLayout>
  )
}
