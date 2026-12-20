import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Range, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const CORNERS = ['左上', '右上', '右下', '左下']

export default function BorderRadiusTool() {
  const [radii, setRadii] = useState<number[]>([16, 16, 16, 16])
  const [vertical, setVertical] = useState<number[]>([16, 16, 16, 16])
  const [split, setSplit] = useState(false)
  const toast = useToast()

  const horizontal = radii.map((value) => `${value}%`).join(' ')
  const verticalPart = vertical.map((value) => `${value}%`).join(' ')
  const value = split ? `${horizontal} / ${verticalPart}` : horizontal

  const setAt = (list: number[], index: number, next: number) => list.map((item, i) => (i === index ? next : item))

  return (
    <ToolLayout title="CSS 圆角生成器" description="用百分比做圆角，形状会随尺寸自适应；斜杠语法能让四个角各是不同椭圆">
      <Panel
        title="预览"
        action={
          <Button variant="ghost" onClick={() => copyText(`border-radius: ${value};`).then((ok) => toast(ok ? '已复制 CSS' : '复制失败', ok ? 'success' : 'error'))}>
            复制 CSS
          </Button>
        }
      >
        <div style={{ display: 'grid', placeItems: 'center', padding: '32px 0', background: 'var(--surface-2)', borderRadius: 'var(--radius-md)' }}>
          <div
            style={{
              width: 200,
              height: 140,
              background: 'color-mix(in srgb, var(--accent) 18%, var(--surface))',
              border: '2px solid var(--accent)',
              borderRadius: value,
            }}
          />
        </div>
        <ResultBox value={`border-radius: ${value};`} rows={2} />
      </Panel>

      <Panel
        title="水平半径（百分比）"
        action={
          <Button variant="ghost" onClick={() => setSplit(!split)}>
            {split ? '关闭垂直半径' : '启用垂直半径（斜杠）'}
          </Button>
        }
      >
        <div style={{ display: 'grid', gap: 10 }}>
          {CORNERS.map((name, index) => (
            <Field key={name} label={`${name} ${radii[index]}%`}>
              <Range value={radii[index]} onChange={(next) => setRadii(setAt(radii, index, next))} min={0} max={100} step={1} ariaLabel={`${name}圆角`} />
            </Field>
          ))}
        </div>
      </Panel>

      {split && (
        <Panel title="垂直半径（百分比）">
          <div style={{ display: 'grid', gap: 10 }}>
            {CORNERS.map((name, index) => (
              <Field key={name} label={`${name} ${vertical[index]}%`}>
                <Range value={vertical[index]} onChange={(next) => setVertical(setAt(vertical, index, next))} min={0} max={100} step={1} ariaLabel={`${name}垂直圆角`} />
              </Field>
            ))}
          </div>
        </Panel>
      )}

      <Panel title="常用形状">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 200 }}>写法</th>
              <th>效果</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['50%', '圆形（正方形）/ 椭圆（矩形）'],
              ['50% 50% 50% 0', '聊天气泡尖角'],
              ['0 50% 0 50%', '叶片形'],
              ['50% 0 50% 0 / 0 50% 0 50%', '花瓣形'],
              ['50% 50% 0 0', '拱门'],
            ].map(([code, effect]) => (
              <tr key={code}>
                <td className="mono">
                  <button
                    onClick={() => copyText(`border-radius: ${code};`).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}
                    style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: 'var(--accent)' }}
                  >
                    {code}
                  </button>
                </td>
                <td className="faint">{effect}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="faint" style={{ marginTop: 10 }}>
          百分比是相对元素自身宽高计算的，所以同一份 CSS 在宽高变化时形状保持一致；用 px 则会变方。
        </p>
      </Panel>
    </ToolLayout>
  )
}
