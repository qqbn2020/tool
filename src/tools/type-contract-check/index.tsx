import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { checkContract } from './contract'

const SAMPLE_TYPE = `interface OrderItem {
  sku: string
  title: string
  price: number
  qty?: number
  tags: string[]
}

interface Order {
  id: number
  status: 'paid' | 'pending' | 'closed'
  createdAt: string
  total: number
  user: { id: number; nickname: string }
  items: OrderItem[]
  remark?: string | null
}`

const SAMPLE_JSON = `{
  "id": 1001,
  "status": "paid",
  "createdAt": "2026-12-23T10:00:00+08:00",
  "total": "199.00",
  "user": { "id": 7, "nickname": "张三" },
  "items": [
    { "sku": "A-1", "title": "机械键盘", "price": 199, "qty": 1, "tags": ["数码"], "gift": true }
  ],
  "extra": 1
}`

export default function TypeContractCheckTool() {
  const [typeSource, setTypeSource] = useState(SAMPLE_TYPE)
  const [jsonText, setJsonText] = useState(SAMPLE_JSON)
  const toast = useToast()

  const result = useMemo(() => {
    try {
      return { ok: true as const, data: checkContract(typeSource, jsonText) }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '校验失败' }
    }
  }, [typeSource, jsonText])

  const copyReport = async () => {
    if (!result.ok) return
    const lines = result.data.issues.map((issue) => '[' + issue.severity + '] ' + issue.path + ' — ' + issue.message)
    const text = result.data.issues.length ? lines.join('\n') : '未发现问题'
    const ok = await copyText(text)
    toast(ok ? '已复制问题清单' : '复制失败', ok ? 'success' : 'error')
  }

  return (
    <ToolLayout title="TS 类型对 JSON 校验" description="把 interface 当契约，检查真实接口返回缺字段、类型不对、多字段的地方">
      <Panel title="类型定义（interface / type）">
        <TextBox value={typeSource} onChange={setTypeSource} rows={12} mono placeholder="粘贴 interface 或 type = { ... }" />
      </Panel>

      <Panel title="JSON 实样">
        <TextBox value={jsonText} onChange={setJsonText} rows={12} mono placeholder="粘贴接口返回的 JSON" />
      </Panel>

      {result.ok ? (
        <>
          <Panel title="校验结果" action={result.data.issues.length ? <Button variant="ghost" onClick={() => void copyReport()}>复制清单</Button> : undefined}>
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span className="chip">根类型 {result.data.rootName}</span>
              <span className="chip">校验字段 {result.data.checkedFields}</span>
              <span className="chip" style={{ color: result.data.errorCount ? '#fff' : undefined, background: result.data.errorCount ? '#dc2626' : undefined, border: result.data.errorCount ? 'none' : undefined }}>
                错误 {result.data.errorCount}
              </span>
              <span className="chip chip-warn">警告 {result.data.warnCount}</span>
            </div>
            {result.data.issues.length === 0 ? (
              <div style={{ fontSize: 13, color: '#15803d' }}>JSON 与类型声明完全一致，可以放心当 mock 用。</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr className="faint">
                      <th style={{ textAlign: 'left', padding: '6px 8px', width: 90 }}>级别</th>
                      <th style={{ textAlign: 'left', padding: '6px 8px' }}>路径</th>
                      <th style={{ textAlign: 'left', padding: '6px 8px' }}>问题</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.data.issues.map((issue, index) => (
                      <tr key={issue.path + index} style={{ borderTop: '1px solid var(--line)' }}>
                        <td style={{ padding: '6px 8px', color: issue.severity === 'error' ? 'var(--danger)' : '#b45309' }}>
                          {issue.severity === 'error' ? '错误' : '警告'}
                        </td>
                        <td className="mono" style={{ padding: '6px 8px', wordBreak: 'break-all' }}>{issue.path}</td>
                        <td style={{ padding: '6px 8px' }}>{issue.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {result.data.notes.length > 0 && (
              <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 12, lineHeight: 1.8 }}>
                {result.data.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            )}
          </Panel>
        </>
      ) : (
        <Panel title="校验失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>支持：interface、type X = {'{'}...{'}'}、可选字段 <span className="mono">?</span>、联合字面量 <span className="mono">'a' | 'b'</span>、数组 <span className="mono">T[]</span> / <span className="mono">Array&lt;T&gt;</span>、内联对象、<span className="mono">Record&lt;string, T&gt;</span>、以及引用其他已声明类型。</li>
          <li>以第一个解析到的声明为根类型；多个 interface 会互相引用，但不对它们各自的根分别校验。</li>
          <li>判定规则：缺必填字段 / 类型不符 / 字段缺失 / 联合值不匹配 = 错误；多出未声明字段、值为 null 但类型不允许 = 警告。</li>
          <li>不支持泛型函数、映射类型（<span className="mono">Partial&lt;T&gt;</span>、<span className="mono">Pick</span>）、条件类型、模板字面量类型、<span className="mono">extends</span> 继承的父类型字段——这些会降级成 unknown 并在提示里说明。</li>
          <li>不做运行时类型收窄、不生成 zod/io-ts 校验器，也不检查业务语义（比如金额精度、时间格式是否合法）。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
