import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { downloadBlob } from '../../shared/lib/file-crypto'
import { formatFileSize } from '../../shared/lib/file-size'
import { normalizeJson5 } from './json5'

const SAMPLE = `// 项目配置（JSONC）
{
  name: 'toolhub',
  version: "1.0.0",
  // 端口可以写十六进制
  port: 0x1f90,
  debug: false,
  tags: [
    'react',
    'vite',   // 尾逗号也允许
  ],
  ratio: .5,
  exponent: 1e-3,
  limit: Infinity,
  scripts: {
    dev: 'vite',
    build: 'vite build',
  },
}`

export default function Json5NormalizeTool() {
  const [input, setInput] = useState(SAMPLE)
  const [mode, setMode] = useState<'pretty' | 'min'>('pretty')
  const toast = useToast()

  const result = useMemo(() => {
    try {
      return { ok: true as const, data: normalizeJson5(input) }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '解析失败' }
    }
  }, [input])

  const output = result.ok ? (mode === 'pretty' ? result.data.pretty : result.data.minified) : ''

  const copy = async () => {
    if (!result.ok) return
    const ok = await copyText(output)
    toast(ok ? '已复制标准 JSON' : '复制失败', ok ? 'success' : 'error')
  }

  return (
    <ToolLayout title="JSON5 / JSONC 转标准 JSON" description="注释、单引号、尾逗号、裸 key、十六进制、NaN 全部转成能过 JSON.parse 的严格 JSON">
      <Panel
        title="宽松 JSON 输入"
        action={
          <div className="row">
            <Button variant="ghost" onClick={() => setInput(SAMPLE)}>填入示例</Button>
            <Button variant="ghost" onClick={() => setInput('')}>清空</Button>
          </div>
        }
      >
        <TextBox value={input} onChange={setInput} rows={14} mono placeholder="// 带注释的 JSONC…" />
      </Panel>

      {result.ok ? (
        <>
          <Panel
            title="标准 JSON"
            action={
              <div className="row">
                <Button variant={mode === 'pretty' ? 'primary' : 'ghost'} onClick={() => setMode('pretty')}>美化</Button>
                <Button variant={mode === 'min' ? 'primary' : 'ghost'} onClick={() => setMode('min')}>压缩</Button>
                <Button variant="ghost" onClick={() => void copy()}>复制</Button>
                <Button
                  variant="ghost"
                  onClick={() => downloadBlob(new Blob([output], { type: 'application/json;charset=utf-8' }), 'normalized.json')}
                >
                  下载 .json
                </Button>
              </div>
            }
          >
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span className="chip">输入 {formatFileSize(result.data.stats.bytes)}</span>
              <span className="chip">输出 {formatFileSize(result.data.stats.outBytes)}</span>
              <span className="chip">注释 {result.data.stats.comments} 处</span>
              <span className="chip chip-ok">改写 {result.data.stats.edits} 处</span>
            </div>
            <ResultBox value={output} rows={16} />
          </Panel>

          <Panel title="改写了什么">
            {result.data.edits.length ? (
              <div style={{ overflowX: 'auto', maxHeight: 280, overflowY: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr className="faint">
                      <th style={{ textAlign: 'left', padding: '6px 8px' }}>行</th>
                      <th style={{ textAlign: 'left', padding: '6px 8px' }}>改写类型</th>
                      <th style={{ textAlign: 'left', padding: '6px 8px' }}>细节</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.data.edits.map((edit, index) => (
                      <tr key={edit.line + '-' + index} style={{ borderTop: '1px solid var(--line)' }}>
                        <td className="mono" style={{ padding: '6px 8px' }}>{edit.line}</td>
                        <td style={{ padding: '6px 8px' }}>{edit.kind}</td>
                        <td className="mono faint" style={{ padding: '6px 8px' }}>{edit.detail}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="faint" style={{ fontSize: 13 }}>输入本身已经是严格 JSON，没有需要改写的地方。</div>
            )}
            {result.data.warnings.length > 0 && (
              <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.8 }}>
                {result.data.warnings.slice(0, 10).map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}
          </Panel>
        </>
      ) : (
        <Panel title="解析失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>自带手写词法与语法分析，不用 <span className="mono">eval</span> / <span className="mono">Function</span>，不会执行输入里的任何代码。</li>
          <li>支持：双斜杠与块注释、单引号、尾逗号、裸 key、<span className="mono">0x</span> 十六进制、<span className="mono">.5 / 1e-3 / +1</span>、<span className="mono">{'\\xNN / \\u{...}'}</span> 转义、字符串行续接。</li>
          <li><span className="mono">NaN</span> 与 <span className="mono">Infinity</span> 在严格 JSON 里没有对应写法，统一替换为 <span className="mono">null</span> 并在报告里点名。</li>
          <li>重复 key 保留最后一个，与 <span className="mono">JSON.parse</span> 行为一致，同时在警告里列出被覆盖的行号。</li>
          <li>只做「宽松 → 严格」这一个方向，不负责反向生成 JSON5，也不做类型推断或 schema 校验。</li>
          <li>注释一律删除（JSON 没有注释语法），因此输出的 <span className="mono">.json</span> 无法再还原原来的注释。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
