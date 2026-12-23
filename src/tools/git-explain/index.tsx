import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Input } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'
import { explainGitCommand, type RiskLevel } from './git'

const SAMPLES = [
  'git reset --hard HEAD~1',
  'git push --force-with-lease origin main',
  'git commit -am "fix: 修复登录跳转"',
  'git clean -fdx',
  'git rebase -i HEAD~3',
  'git log --oneline --graph -20',
]

const RISK_COLOR: Record<RiskLevel, string> = {
  安全: '#15803d',
  注意: '#b45309',
  危险: '#dc2626',
  毁灭性: '#7f1d1d',
}

export default function GitExplainTool() {
  const [input, setInput] = useState('git reset --hard HEAD~1')
  const toast = useToast()

  const result = useMemo(() => {
    try {
      return { ok: true as const, data: explainGitCommand(input) }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '解析失败' }
    }
  }, [input])

  const copy = async (text: string) => {
    const ok = await copyText(text)
    toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error')
  }

  return (
    <ToolLayout title="Git 命令解释器" description="一条 Git 命令拆成逐段说明，标出危险等级，并给出出事后的补救命令">
      <Panel title="命令">
        <Input value={input} onChange={setInput} placeholder="git push --force origin main" ariaLabel="Git 命令" />
        <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
          {SAMPLES.map((sample) => (
            <Button key={sample} variant="ghost" onClick={() => setInput(sample)}>
              {sample}
            </Button>
          ))}
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="一句话结论">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
              <span
                className="chip"
                style={{ color: '#fff', background: RISK_COLOR[result.data.risk.level], border: 'none' }}
              >
                风险：{result.data.risk.level}
              </span>
            </div>
            <div style={{ fontSize: 14, lineHeight: 1.8 }}>{result.data.summary}</div>
          </Panel>

          <Panel title="逐段解释">
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr className="faint">
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>片段</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>类型</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>含义</th>
                  </tr>
                </thead>
                <tbody>
                  {result.data.parts.map((part, index) => (
                    <tr key={part.token + '-' + index} style={{ borderTop: '1px solid var(--line)' }}>
                      <td className="mono" style={{ padding: '6px 8px', whiteSpace: 'nowrap' }}>{part.token}</td>
                      <td className="faint" style={{ padding: '6px 8px', whiteSpace: 'nowrap' }}>{part.kind}</td>
                      <td style={{ padding: '6px 8px' }}>{part.explain}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel
            title="风险与补救"
            action={<Button variant="ghost" onClick={() => void copy(result.data.risk.recovery.join('\n'))}>复制补救命令</Button>}
          >
            {result.data.risk.reasons.length ? (
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
                {result.data.risk.reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            ) : (
              <div className="faint" style={{ fontSize: 13 }}>没有发现会丢数据的写法。</div>
            )}
            <div style={{ marginTop: 12 }}>
              <div className="faint" style={{ fontSize: 12, marginBottom: 4 }}>出事后怎么办</div>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
                {result.data.risk.recovery.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            {result.data.warnings.length > 0 && (
              <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.8 }}>
                {result.data.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}
          </Panel>
        </>
      ) : (
        <Panel title="无法解释">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
          <div className="faint" style={{ fontSize: 12, marginTop: 6 }}>只支持单条 git 命令，不支持管道、&&、换行拼接。</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>纯查表解释，不会执行任何命令，也不联网；解释基于常见用法，不针对你的仓库状态。</li>
          <li>词典覆盖 add / commit / push / pull / rebase / reset / merge / revert / checkout / switch / restore / branch / stash / clean / log / diff / reflog / filter-branch 等 40 多个子命令与常见参数。</li>
          <li>风险等级只看命令字面：同样的 <span className="mono">reset --hard</span>，有没有未提交改动决定实际损失，工具无法判断你的工作区状态。</li>
          <li>未收录的参数会标注「未收录」，并建议 <span className="mono">git help &lt;子命令&gt;</span>。</li>
          <li>一次只解析一条命令：带 <span className="mono">|</span>、<span className="mono">&amp;&amp;</span>、分号或换行的输入会直接报错。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
