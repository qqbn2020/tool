import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const UP_NAMES = ['base', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl', '7xl', '8xl']
const DOWN_NAMES = ['base', 'sm', 'xs', '2xs', '3xs', '4xs', '5xs', '6xs']

const RATIOS = [
  { value: '1.125', label: '1.125 大二度（保守）' },
  { value: '1.2', label: '1.2 小三度（常用）' },
  { value: '1.25', label: '1.25 大三度（推荐）' },
  { value: '1.333', label: '1.333 纯四度' },
  { value: '1.414', label: '1.414 增四度' },
  { value: '1.5', label: '1.5 纯五度（对比强）' },
  { value: '1.618', label: '1.618 黄金比' },
]

export default function FontScaleTool() {
  const toast = useToast()
  const [base, setBase] = useState('16')
  const [ratio, setRatio] = useState('1.25')
  const [up, setUp] = useState('5')
  const [down, setDown] = useState('2')
  const [unit, setUnit] = useState('rem')
  const [nameStyle, setNameStyle] = useState('t-shirt')

  const steps = useMemo(() => {
    const basePx = Number(base) || 16
    const step = Number(ratio)
    const upCount = Math.min(Number(up), UP_NAMES.length - 1)
    const downCount = Math.min(Number(down), DOWN_NAMES.length - 1)
    const list: { name: string; px: number }[] = []
    for (let i = upCount; i >= -downCount; i--) {
      const px = basePx * Math.pow(step, i)
      const name =
        i === 0
          ? 'base'
          : i > 0
            ? UP_NAMES[i]
            : DOWN_NAMES[Math.abs(i)]
      list.push({ name: nameStyle === 't-shirt' ? name : `fs-${i >= 0 ? `p${i}` : `m${Math.abs(i)}`}`, px })
    }
    return list
  }, [base, ratio, up, down, nameStyle])

  const css = useMemo(() => {
    const basePx = Number(base) || 16
    const lines = steps.map(({ name, px }) => {
      const value = unit === 'rem' ? `${(px / basePx).toFixed(4).replace(/0+$/, '').replace(/\.$/, '.0')}rem` : `${Math.round(px * 10) / 10}px`
      return `  --${name}: ${value};`
    })
    return `:root {\n${lines.join('\n')}\n}\n\n/* 用法 */\nh1 { font-size: var(--3xl); }\nbody { font-size: var(--base); }`
  }, [steps, unit, base])

  return (
    <ToolLayout
      title="字号阶梯生成"
      description="用一个比例把正文到标题串成一条协调的音阶，避免字号随手写导致层级混乱"
    >
      <Panel title="参数">
        <div className="grid2">
          <Field label="基准字号 (px)" hint="正文常用 16，中文正文可 15 或 16">
            <Input value={base} onChange={setBase} type="number" min={10} max={24} />
          </Field>
          <Field label="模块化比例">
            <Select value={ratio} onChange={setRatio} options={RATIOS} />
          </Field>
        </div>
        <div className="grid2">
          <Field label="向上级数">
            <Input value={up} onChange={setUp} type="number" min={0} max={8} />
          </Field>
          <Field label="向下级数">
            <Input value={down} onChange={setDown} type="number" min={0} max={5} />
          </Field>
        </div>
        <div className="grid2">
          <Field label="输出单位">
            <Select
              value={unit}
              onChange={setUnit}
              options={[
                { value: 'rem', label: 'rem（跟随用户字号设置）' },
                { value: 'px', label: 'px' },
              ]}
            />
          </Field>
          <Field label="命名方式">
            <Select
              value={nameStyle}
              onChange={setNameStyle}
              options={[
                { value: 't-shirt', label: 'base / sm / lg / 2xl' },
                { value: 'step', label: 'fs-p1 / fs-m1（按级数）' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      <Panel title="对照表">
        <table className="data-table">
          <thead>
            <tr>
              <th>名称</th>
              <th>px</th>
              <th>rem</th>
              <th>预览</th>
            </tr>
          </thead>
          <tbody>
            {steps.map(({ name, px }) => (
              <tr key={name}>
                <td className="mono">--{name}</td>
                <td>{Math.round(px * 10) / 10}</td>
                <td className="mono">{(px / (Number(base) || 16)).toFixed(3)}</td>
                <td style={{ fontSize: Math.min(px, 44), lineHeight: 1.25 }}>ToolHub 工具箱 Aa</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="CSS 变量">
        <ResultBox value={css} rows={steps.length + 6} />
        <div className="row" style={{ marginTop: 8 }}>
          <Button
            onClick={async () => {
              const ok = await copyText(css)
              toast(ok ? '已复制 CSS' : '复制失败', ok ? 'success' : 'error')
            }}
          >
            复制 CSS
          </Button>
        </div>
      </Panel>

      <Panel title="排版提示">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>正文用 `rem` 的好处是用户放大浏览器字号时整站跟着放大，无障碍更好。</li>
          <li>一个页面通常只用 3–4 个字号，级数开太多反而失去层级感。</li>
          <li>行高建议正文 1.6–1.75、标题 1.2–1.3，字号越大行高越小。</li>
          <li>中文比英文「重」，同字号下观感更大，做中英混排时可把中文基准降 1px。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
