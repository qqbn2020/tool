import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { TextBox, Segmented } from '../../shared/components/Controls'

const SAMPLE = '把长文搬去各个平台最烦的就是字数：微博 140 字、小红书正文 1000 字、X（推特）按权重算 280，中文两个字算 1 个权重。这段文字可以拿来看看各平台余量。'

interface Platform {
  name: string
  limit: number
  unit: string
  note: string
  weight: (text: string) => number
}

const cjk = (text: string): number => (text.match(/[\u3400-\u9fff\uf900-\ufaff\u3000-\u303f\uff00-\uffef]/g) ?? []).length

const PLATFORMS: Platform[] = [
  { name: '微博', limit: 140, unit: '字', note: '含标点与表情，链接按 23 字算', weight: (text) => text.length },
  { name: '小红书 标题', limit: 20, unit: '字', note: '标题超过 20 字会被截断', weight: (text) => text.length },
  { name: '小红书 正文', limit: 1000, unit: '字', note: '正文上限 1000 字', weight: (text) => text.length },
  { name: 'X（推特）', limit: 280, unit: '权重', note: '中日韩字符按 2 计，链接统一 23', weight: (text) => text.length + cjk(text) },
  { name: '微信公众号 摘要', limit: 120, unit: '字', note: '摘要显示在分享卡片上', weight: (text) => text.length },
  { name: '抖音 作品描述', limit: 1000, unit: '字', note: '描述上限 1000 字', weight: (text) => text.length },
  { name: 'B 站 视频简介', limit: 2000, unit: '字', note: '简介上限 2000 字', weight: (text) => text.length },
  { name: '短信（单条）', limit: 70, unit: '字', note: '中文 70 字一条，超出按多条计费', weight: (text) => text.length },
  { name: '领英 动态', limit: 3000, unit: '字符', note: '超过 1300 字符会被折叠“展开”', weight: (text) => text.length },
  { name: '知乎 回答', limit: 20000, unit: '字', note: '回答正文上限', weight: (text) => text.length },
]

export default function WordLimitsTool() {
  const [text, setText] = useState(SAMPLE)
  const [mode, setMode] = useState<'all' | 'overflow'>('all')

  const stats = useMemo(() => {
    const chars = text.length
    const noSpace = text.replace(/\s/g, '').length
    const cjkCount = cjk(text)
    const words = text.split(/\s+/).filter(Boolean).length
    const paras = text.split(/\n+/).filter((line) => line.trim()).length
    return { chars, noSpace, cjkCount, words, paras }
  }, [text])

  const rows = useMemo(
    () =>
      PLATFORMS.map((platform) => {
        const used = platform.weight(text)
        const percent = Math.min(100, (used / platform.limit) * 100)
        return { ...platform, used, percent, over: used > platform.limit, left: platform.limit - used }
      }).filter((row) => (mode === 'overflow' ? row.over : true)),
    [text, mode],
  )

  return (
    <ToolLayout title="平台字数校验" description="一份文案发到十个平台，先看清哪几个会超限、差多少">
      <Panel title="文案">
        <TextBox value={text} onChange={setText} rows={9} placeholder="粘贴要发布的文案" />
        <div className="row" style={{ marginTop: 12, gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <Segmented
            value={mode}
            onChange={(value) => setMode(value as 'all' | 'overflow')}
            options={[
              { value: 'all', label: '全部平台' },
              { value: 'overflow', label: '只看超限' },
            ]}
          />
          <span className="chip">总字符 {stats.chars}</span>
          <span className="chip">不含空白 {stats.noSpace}</span>
          <span className="chip">中文 {stats.cjkCount}</span>
          <span className="chip">英文词 {stats.words}</span>
          <span className="chip">段落 {stats.paras}</span>
        </div>
      </Panel>

      <Panel title="各平台用量">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 130 }}>平台</th>
              <th style={{ width: 110 }}>用量 / 上限</th>
              <th style={{ width: 150 }}>进度</th>
              <th style={{ width: 90 }}>余量</th>
              <th>说明</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name}>
                <td style={{ fontWeight: 500 }}>{row.name}</td>
                <td className="mono" style={{ color: row.over ? 'var(--danger)' : undefined }}>
                  {row.used} / {row.limit} {row.unit}
                </td>
                <td>
                  <div style={{ height: 8, background: 'var(--surface-3)', borderRadius: 999, overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${row.percent}%`,
                        height: '100%',
                        background: row.over ? 'var(--danger)' : row.percent > 85 ? 'var(--warning)' : 'var(--success)',
                        transition: 'width 0.2s ease',
                      }}
                    />
                  </div>
                </td>
                <td className="mono" style={{ color: row.over ? 'var(--danger)' : 'var(--text-muted)' }}>
                  {row.over ? `超 ${-row.left}` : row.left}
                </td>
                <td style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{row.note}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="faint">没有超限的平台</td>
              </tr>
            )}
          </tbody>
        </table>
      </Panel>

      <Panel title="换算说明">
        <table className="data-table">
          <tbody>
            <tr>
              <td style={{ width: 150 }}>X（推特）权重</td>
              <td>拉丁字母、数字、空格各 1；中日韩与全角标点各 2。例：88 个中文字 = 176 权重。</td>
            </tr>
            <tr>
              <td>短信条数</td>
              <td>{Math.max(1, Math.ceil(stats.chars / 70))} 条（每 70 字一条，超出按多条计费）</td>
            </tr>
            <tr>
              <td>小红书标题</td>
              <td>超过 20 字会被折叠，建议控制在 16–20 字。</td>
            </tr>
          </tbody>
        </table>
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          各平台规则会调整，数值按 2026 年公开上限整理；带链接的文案实际占用可能更少（多数平台把链接统一折算），
          这里的计数按原始字符统计，属于偏保守的估计。
        </p>
      </Panel>
    </ToolLayout>
  )
}
