import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox } from '../../shared/components/Controls'

const SCALE: { step: string; px: number }[] = [
  { step: '0', px: 0 },
  { step: 'px', px: 1 },
  { step: '0.5', px: 2 },
  { step: '1', px: 4 },
  { step: '1.5', px: 6 },
  { step: '2', px: 8 },
  { step: '2.5', px: 10 },
  { step: '3', px: 12 },
  { step: '3.5', px: 14 },
  { step: '4', px: 16 },
  { step: '5', px: 20 },
  { step: '6', px: 24 },
  { step: '7', px: 28 },
  { step: '8', px: 32 },
  { step: '9', px: 36 },
  { step: '10', px: 40 },
  { step: '11', px: 44 },
  { step: '12', px: 48 },
  { step: '14', px: 56 },
  { step: '16', px: 64 },
  { step: '20', px: 80 },
  { step: '24', px: 96 },
  { step: '28', px: 112 },
  { step: '32', px: 128 },
  { step: '36', px: 144 },
  { step: '40', px: 160 },
  { step: '44', px: 176 },
  { step: '48', px: 192 },
  { step: '52', px: 208 },
  { step: '56', px: 224 },
  { step: '60', px: 240 },
  { step: '64', px: 256 },
  { step: '72', px: 288 },
  { step: '80', px: 320 },
  { step: '96', px: 384 },
]

const PREFIXES = ['p', 'm', 'gap', 'space-x', 'w', 'h']

export default function TailwindSpacingTool() {
  const [px, setPx] = useState('24')
  const [root, setRoot] = useState('16')

  const rootPx = Math.max(8, Number(root) || 16)

  const result = useMemo(() => {
    const value = Number(px)
    if (!Number.isFinite(value) || value < 0) {
      return { exact: null, nearest: null, rem: '', arbitrary: '', error: '请输入不小于 0 的数字' }
    }
    const exact = SCALE.find((item) => item.px === value) ?? null
    const nearest = [...SCALE].sort((a, b) => Math.abs(a.px - value) - Math.abs(b.px - value))[0] ?? null
    const rem = (value / rootPx).toFixed(value % rootPx === 0 ? 0 : 3).replace(/\.?0+$/, '')
    return { exact, nearest, rem: `${rem}rem`, arbitrary: `[${value}px]`, error: '' }
  }, [px, rootPx])

  const classList = useMemo(() => {
    if (!result.exact) return ''
    return PREFIXES.map((prefix) => `${prefix}-${result.exact?.step}`).join('\n')
  }, [result.exact])

  const styleSnippet = useMemo(() => {
    const value = Number(px)
    if (!Number.isFinite(value)) return ''
    return `/* 等价写法 */
padding: ${value}px;
padding: ${result.rem};        /* 根字号 ${rootPx}px 时 */
--spacing: ${value / rootPx}rem;`
  }, [px, result.rem, rootPx])

  return (
    <ToolLayout
      title="Tailwind 间距对照"
      description="Tailwind 默认间距刻度是 0.25rem 的倍数，这里做像素 ↔ 类名双向查表，并给出任意值写法"
    >
      <Panel title="换算">
        <div className="grid2">
          <Field label="像素值 (px)">
            <Input value={px} onChange={setPx} type="number" min={0} />
          </Field>
          <Field label="根字号 (px)" hint="Tailwind 默认按 16px 计算 rem">
            <Input value={root} onChange={setRoot} type="number" min={8} max={24} />
          </Field>
        </div>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
          {result.error ? (
            <span className="chip" style={{ color: 'var(--danger)' }}>{result.error}</span>
          ) : (
            <>
              <span className={result.exact ? 'chip-ok chip' : 'chip'}>
                {result.exact ? `精确匹配：${result.exact.step}` : `刻度上没有 ${px}px，最近是 ${result.nearest?.step}（${result.nearest?.px}px）`}
              </span>
              <span className="chip">= {result.rem}</span>
              <span className="chip">任意值写法：{result.arbitrary}</span>
            </>
          )}
        </div>
      </Panel>

      {!result.error && (
        <>
          <Panel title="对应类名">
            <ResultBox value={classList || `精确刻度里没有 ${px}px，请用任意值写法：p-${result.arbitrary}`} rows={6} />
          </Panel>

          <Panel title="CSS 等价写法">
            <ResultBox value={styleSnippet} rows={6} />
          </Panel>
        </>
      )}

      <Panel title="间距刻度表" action={<span className="chip">0.25rem 步进</span>}>
        <table className="data-table">
          <thead>
            <tr>
              <th>类名后缀</th>
              <th>像素</th>
              <th>rem</th>
              <th>对应类名</th>
            </tr>
          </thead>
          <tbody>
            {SCALE.map((item) => (
              <tr key={item.step} style={result.exact?.step === item.step ? { background: 'var(--surface-hover)' } : undefined}>
                <td className="mono">{item.step}</td>
                <td className="mono">{item.px}</td>
                <td className="mono faint">{(item.px / 16).toFixed(item.px % 16 === 0 ? 0 : 3).replace(/\.?0+$/, '') || '0'}</td>
                <td className="mono faint">p-{item.step} · m-{item.step} · gap-{item.step}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="使用提示">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>刻度外的值直接写任意值：`p-[18px]`、`w-[37%]`、`gap-[1.2rem]`，不需要改配置文件。</li>
          <li>Tailwind v4 用 `--spacing` 变量统一控制比例（默认 0.25rem），改一个变量即可整体放大间距。</li>
          <li>`space-x-*` 作用于子元素之间的 `margin-left`，在有 `gap` 的 flex 布局里会叠加，二选一即可。</li>
          <li>负数间距写 `-mt-4`、`-m-2`，不是 `m--4`；`-0` 与 `0` 等价，没必要写负零。</li>
          <li>根字号被改成 62.5% 之类的项目里，`rem` 类名代表的像素会变，此时用像素任意值更可控。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
