import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Input } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'
import { analyzeRegexDialect } from './regexdialect'

const LEVEL_COLOR: Record<string, string> = {
  可直接用: '#15803d',
  需注意: '#b45309',
  不兼容: '#dc2626',
}

const SUPPORT_MARK: Record<string, string> = { ok: '✓', warn: '△', no: '✗' }
const SUPPORT_COLOR: Record<string, string> = { ok: '#15803d', warn: '#b45309', no: '#dc2626' }

export default function RegexDialectTool() {
  const [input, setInput] = useState('(?<year>\\d{4})-(?P<month>\\d{2})')
  const toast = useToast()

  const result = useMemo(() => {
    try {
      return { ok: true as const, data: analyzeRegexDialect(input) }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '检查失败' }
    }
  }, [input])

  const copy = async (text: string) => {
    const ok = await copyText(text)
    toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error')
  }

  return (
    <ToolLayout title="正则方言兼容检查" description="看清一条正则用到的语法在 JS / Python / PHP / Go / POSIX 里哪些能跑、哪些要改写">
      <Panel title="正则">
        <Input value={input} onChange={setInput} placeholder="/(?<year>\d{4})/i" ariaLabel="正则表达式" />
        <div className="faint" style={{ fontSize: 12, marginTop: 8 }}>
          支持 <span className="mono">/pattern/flags</span> 写法，也支持只贴 pattern；flags 会参与判断（如 s、x、u）。
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="各引擎结论">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
              {result.data.verdicts.map((verdict) => (
                <span
                  key={verdict.engine}
                  className="chip"
                  style={{ color: '#fff', background: LEVEL_COLOR[verdict.level], border: 'none' }}
                >
                  {verdict.engine} · {verdict.level}
                </span>
              ))}
            </div>
            <div style={{ overflowX: 'auto', marginTop: 12 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr className="faint">
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>引擎</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>结论</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>原因 / 说明</th>
                  </tr>
                </thead>
                <tbody>
                  {result.data.verdicts.map((verdict) => (
                    <tr key={verdict.engine} style={{ borderTop: '1px solid var(--line)' }}>
                      <td style={{ padding: '6px 8px', whiteSpace: 'nowrap' }}>{verdict.label}</td>
                      <td style={{ padding: '6px 8px', color: LEVEL_COLOR[verdict.level], whiteSpace: 'nowrap' }}>{verdict.level}</td>
                      <td className="faint" style={{ padding: '6px 8px' }}>
                        {verdict.issues.length ? verdict.issues.join('；') : verdict.note}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title="识别到的语法">
            {result.data.features.length ? (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr className="faint">
                      <th style={{ textAlign: 'left', padding: '6px 8px' }}>语法</th>
                      {result.data.verdicts.map((verdict) => (
                        <th key={verdict.engine} style={{ textAlign: 'center', padding: '6px 8px' }}>{verdict.engine}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.data.features.map((feature) => (
                      <tr key={feature.id} style={{ borderTop: '1px solid var(--line)' }}>
                        <td style={{ padding: '6px 8px' }}>
                          <div>{feature.label}</div>
                          <div className="mono faint" style={{ fontSize: 11 }}>{feature.sample}</div>
                        </td>
                        {result.data.verdicts.map((verdict) => {
                          const support = feature.support[verdict.engine]
                          return (
                            <td
                              key={verdict.engine}
                              style={{ padding: '6px 8px', textAlign: 'center', color: SUPPORT_COLOR[support] }}
                              title={feature.note}
                            >
                              {SUPPORT_MARK[support]}
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="faint" style={{ fontSize: 13 }}>没有识别到方言相关语法，这条正则属于各引擎通用的基础写法。</div>
            )}
            <div className="faint" style={{ fontSize: 12, marginTop: 8 }}>✓ 支持　△ 有条件支持　✗ 不支持（鼠标悬停单元格可看细节）</div>
          </Panel>

          {result.data.suggestions.length > 0 && (
            <Panel
              title="改写建议"
              action={<Button variant="ghost" onClick={() => void copy(result.data.suggestions.join('\n'))}>复制建议</Button>}
            >
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
                {result.data.suggestions.map((suggestion) => (
                  <li key={suggestion}>{suggestion}</li>
                ))}
              </ul>
            </Panel>
          )}

          <Panel title="细节">
            <ResultBoxLike value={result.data.pattern} flags={result.data.flags} error={result.data.jsSyntaxError} warnings={result.data.warnings} />
          </Panel>
        </>
      ) : (
        <Panel title="检查失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>静态特征识别：靠语法片段判断，不做真正的语义编译，个别边角写法（如字符类里的转义）可能漏判。</li>
          <li>JS 那一列会用 <span className="mono">new RegExp</span> 实际编译一次，语法错误会直接标出来。</li>
          <li>Python 列按 CPython 3.11+ 的 <span className="mono">re</span> 模块口径：原子分组、占有量词算「有条件支持」。</li>
          <li>Go 列按 <span className="mono">regexp</span>（RE2）口径：后行断言、反向引用一律不支持，这是引擎设计决定的。</li>
          <li>POSIX 列按 <span className="mono">grep -E</span> 口径，只有基础语法，没有断言、没有非贪婪量词。</li>
          <li>不判断具体的运行时差异（如 Safari 旧版本后行断言、.NET 的平衡组），也不给出可执行的多语言代码。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}

const ResultBoxLike = ({ value, flags, error, warnings }: { value: string; flags: string; error: string | null; warnings: string[] }) => (
  <div style={{ fontSize: 13, lineHeight: 1.9 }}>
    <div>
      <span className="faint">pattern：</span>
      <span className="mono">{value}</span>
    </div>
    <div>
      <span className="faint">flags：</span>
      <span className="mono">{flags || '（无）'}</span>
    </div>
    <div>
      <span className="faint">JS 编译：</span>
      {error ? <span style={{ color: 'var(--danger)' }}>{error}</span> : <span style={{ color: 'var(--success)' }}>通过</span>}
    </div>
    {warnings.length > 0 && (
      <ul className="faint" style={{ margin: '8px 0 0', paddingLeft: 18 }}>
        {warnings.map((warning) => (
          <li key={warning}>{warning}</li>
        ))}
      </ul>
    )}
  </div>
)
