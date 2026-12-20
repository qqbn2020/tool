import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './url-parser.module.css'

interface ParsedUrl {
  url: URL
  autoProtocol: boolean
  params: { key: string; value: string }[]
}

export default function UrlParserTool() {
  const [input, setInput] = useState('')
  const toast = useToast()

  const parsed = useMemo<ParsedUrl | { error: string } | null>(() => {
    const raw = input.trim()
    if (!raw) return null
    try {
      const url = new URL(raw)
      return {
        url,
        autoProtocol: false,
        params: Array.from(url.searchParams.entries()).map(([key, value]) => ({ key, value })),
      }
    } catch {
      try {
        const url = new URL(`https://${raw}`)
        return {
          url,
          autoProtocol: true,
          params: Array.from(url.searchParams.entries()).map(([key, value]) => ({ key, value })),
        }
      } catch {
        return { error: '无法解析，请检查链接格式' }
      }
    }
  }, [input])

  const ok = parsed && !('error' in parsed) ? parsed : null

  const paramsJson = useMemo(() => {
    if (!ok) return ''
    const record: Record<string, string | string[]> = {}
    ok.params.forEach(({ key, value }) => {
      const existing = record[key]
      if (existing === undefined) record[key] = value
      else if (Array.isArray(existing)) existing.push(value)
      else record[key] = [existing, value]
    })
    return JSON.stringify(record, null, 2)
  }, [ok])

  const rows = ok
    ? [
        { label: '协议', value: ok.url.protocol.replace(':', '') },
        { label: '主机', value: ok.url.hostname },
        { label: '端口', value: ok.url.port || '默认' },
        { label: '路径', value: ok.url.pathname },
        { label: 'Hash', value: ok.url.hash || '无' },
        { label: '来源', value: ok.url.origin },
      ]
    : []

  return (
    <ToolLayout title="URL 解析" description="拆解链接各组成部分，查询参数按 key/value 解码展示；不会请求该地址">
      <Panel title="链接">
        <TextBox
          value={input}
          onChange={setInput}
          placeholder="https://example.com/path?keyword=toolhub&page=2#section"
          rows={3}
          mono={false}
        />
      </Panel>

      {parsed && 'error' in parsed && <div className={styles.error}>{parsed.error}</div>}

      {ok && (
        <>
          {ok.autoProtocol && (
            <div className={styles.notice}>链接未写协议，已按 https:// 补全解析</div>
          )}

          <Panel
            title="结构"
            action={
              <Button
                variant="ghost"
                onClick={async () => {
                  if (await copyText(ok.url.toString())) toast('已复制完整链接', 'success')
                }}
              >
                复制链接
              </Button>
            }
          >
            <div className={styles.fields}>
              {rows.map((row) => (
                <div className={styles.field} key={row.label}>
                  <span className={styles.label}>{row.label}</span>
                  <span className={styles.value}>{row.value}</span>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title={`查询参数（${ok.params.length}）`}>
            {ok.params.length === 0 ? (
              <div className={styles.empty}>该链接没有查询参数</div>
            ) : (
              <div className={styles.tableWrap}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th style={{ width: 40 }}>#</th>
                      <th>Key</th>
                      <th>Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ok.params.map((param, index) => (
                      <tr key={`${param.key}-${index}`}>
                        <td className="muted">{index + 1}</td>
                        <td className="mono">{param.key}</td>
                        <td className="mono">{param.value || <span className="faint">（空）</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          <Panel
            title="参数 JSON"
            action={
              <Button
                variant="ghost"
                onClick={async () => {
                  if (await copyText(paramsJson)) toast('已复制 JSON', 'success')
                }}
              >
                复制
              </Button>
            }
          >
            <ResultBox value={paramsJson} rows={8} />
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
