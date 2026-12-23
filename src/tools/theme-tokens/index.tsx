import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { buildTheme, type ThemeOptions } from './tokens'

export default function ThemeTokensTool() {
  const [primary, setPrimary] = useState('#2563eb')
  const [radius, setRadius] = useState('8')
  const [darkSelector, setDarkSelector] = useState<ThemeOptions['darkSelector']>('attribute')
  const toast = useToast()

  const result = useMemo(() => {
    try {
      const parsedRadius = Number(radius)
      return { ok: true as const, ...buildTheme({ primary, radius: Number.isFinite(parsedRadius) ? parsedRadius : 8, darkSelector }) }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '解析失败' }
    }
  }, [primary, radius, darkSelector])

  const copy = async () => {
    if (!result.ok) return
    const ok = await copyText(result.css)
    toast(ok ? '已复制 CSS' : '复制失败', ok ? 'success' : 'error')
  }

  return (
    <ToolLayout title="主题色板与 CSS 变量" description="给一个主色，得到 50–900 色阶、light/dark 两套语义变量，以及 WCAG 对比度体检">
      <Panel title="主色与参数">
        <div className="grid2">
          <Field label="主色">
            <div className="row">
              <input
                type="color"
                value={/^#[0-9a-fA-F]{6}$/.test(primary) ? primary : '#2563eb'}
                onChange={(event) => setPrimary(event.target.value)}
                style={{ width: 44, height: 34, border: '1px solid var(--line)', borderRadius: 6, background: 'transparent' }}
                aria-label="选择主色"
              />
              <Input value={primary} onChange={setPrimary} placeholder="#2563eb" ariaLabel="主色十六进制" />
            </div>
          </Field>
          <Field label="圆角（px）" hint="写入 --radius">
            <Input value={radius} onChange={setRadius} placeholder="8" ariaLabel="圆角" />
          </Field>
        </div>
        <div style={{ marginTop: 12 }}>
          <Field label="深色主题的挂载方式">
            <Select
              value={darkSelector}
              onChange={(value) => setDarkSelector(value as ThemeOptions['darkSelector'])}
              options={[
                { value: 'attribute', label: '[data-theme="dark"] 属性切换' },
                { value: 'media', label: 'prefers-color-scheme 跟随系统' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="色阶">
            <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
              {result.scale.map((item) => (
                <div key={item.step} style={{ width: 74, textAlign: 'center' }}>
                  <div style={{ height: 46, borderRadius: 8, background: item.hex, border: '1px solid rgba(0,0,0,0.06)' }} />
                  <div className="faint" style={{ fontSize: 11, marginTop: 4 }}>
                    {item.step}
                  </div>
                  <div className="mono faint" style={{ fontSize: 10 }}>{item.hex}</div>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="对比度体检">
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr className="faint">
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>组合</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>前景 / 背景</th>
                    <th style={{ textAlign: 'right', padding: '6px 8px' }}>对比度</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>等级</th>
                  </tr>
                </thead>
                <tbody>
                  {result.checks.map((check) => (
                    <tr key={check.name} style={{ borderTop: '1px solid var(--line)' }}>
                      <td style={{ padding: '6px 8px' }}>{check.name}</td>
                      <td style={{ padding: '6px 8px' }}>
                        <span className="mono">{check.fg}</span>
                        <span className="faint"> on </span>
                        <span className="mono">{check.bg}</span>
                      </td>
                      <td style={{ padding: '6px 8px', textAlign: 'right' }}>{check.ratio.toFixed(2)}:1</td>
                      <td style={{ padding: '6px 8px', color: check.level === '不达标' ? 'var(--danger)' : undefined }}>{check.level}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {result.warnings.length > 0 && (
              <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.8 }}>
                {result.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            title="CSS 变量"
            action={
              <Button variant="ghost" onClick={() => void copy()}>
                复制 CSS
              </Button>
            }
          >
            <ResultBox value={result.css} rows={26} />
          </Panel>
        </>
      ) : (
        <Panel title="生成失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>色阶在 HSL 空间按固定明度插值生成，500 就是你的主色本身，其余色阶只改明度和饱和度，所以不会跑偏到别的色相。</li>
          <li>语义变量包括 <span className="mono">--bg / --surface / --surface-alt / --border / --text / --text-muted / --primary / --primary-hover / --on-primary / --ring / --danger / --success</span>。</li>
          <li>对比度按 WCAG 2.1 公式计算：≥7 记 AA+，≥4.5 记 AA，≥3 只够大字号（18px 粗体或 24px）。</li>
          <li>色阶是「够用」的近似：主色极亮或极暗时（比如纯白、纯黑的邻近色），生成的浅色阶可能几乎无差别。</li>
          <li>只输出 CSS 变量，不生成组件样式；也不处理 P3 色域、透明度叠加与深色模式下的阴影。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
