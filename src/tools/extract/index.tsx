import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { useToast } from '../../shared/components/Toast'
import styles from './extract.module.css'
import { Button, TextBox, ResultBox, Select, Input } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'

interface Preset {
  value: string
  label: string
  pattern: string
  flags: string
}

const PRESETS: Preset[] = [
  { value: 'email', label: '邮箱', pattern: '[\\w.+-]+@[\\w-]+\\.[\\w.-]+', flags: 'g' },
  { value: 'phone', label: '手机号（中国大陆）', pattern: '(?<!\\d)1[3-9]\\d{9}(?!\\d)', flags: 'g' },
  { value: 'url', label: '链接 URL', pattern: 'https?://[^\\s"\'<>()]+', flags: 'g' },
  { value: 'ipv4', label: 'IPv4 地址', pattern: '\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b', flags: 'g' },
  { value: 'domain', label: '域名', pattern: '\\b(?:[a-zA-Z0-9-]+\\.)+[a-zA-Z]{2,}\\b', flags: 'g' },
  { value: 'date', label: '日期', pattern: '\\d{4}[-/年]\\d{1,2}[-/月]\\d{1,2}日?', flags: 'g' },
  { value: 'idcard', label: '身份证号', pattern: '(?<!\\d)\\d{17}[\\dXx](?!\\d)', flags: 'g' },
  { value: 'number', label: '数字', pattern: '-?\\d+(?:\\.\\d+)?', flags: 'g' },
  { value: 'chinese', label: '连续中文', pattern: '[\\u4e00-\\u9fa5]+', flags: 'g' },
  { value: 'tag', label: '话题标签 #tag', pattern: '#[^\\s#]+', flags: 'g' },
  { value: 'custom', label: '自定义正则…', pattern: '', flags: 'g' },
]

const SAMPLE = `联系邮箱：sales@example.com、support@qq.com
客服电话 13812345678，备用 15987654321
官网 https://qqbn2020.github.io/tool/ 与 http://example.com/docs?page=2
服务器 192.168.1.10 与 10.0.0.5，更新日期 2026-12-20`

export default function ExtractTool() {
  const [presetValue, setPresetValue] = useState('email')
  const [custom, setCustom] = useState('')
  const [flags, setFlags] = useState('g')
  const [input, setInput] = useState(SAMPLE)
  const [unique, setUnique] = useState(true)
  const toast = useToast()

  const preset = PRESETS.find((item) => item.value === presetValue) ?? PRESETS[0]
  const source = presetValue === 'custom' ? custom : preset.pattern

  const { matches, error } = useMemo(() => {
    if (!input.trim() || !source.trim()) return { matches: [] as string[], error: '' }
    try {
      const pattern = source.startsWith('/') && source.lastIndexOf('/') > 0
        ? source.slice(1, source.lastIndexOf('/'))
        : source
      const inlineFlags = source.startsWith('/') ? source.slice(source.lastIndexOf('/') + 1) : ''
      const re = new RegExp(pattern, presetValue === 'custom' ? `${flags.includes('g') ? flags : `${flags}g`}` : `g${inlineFlags}`)
      const found: string[] = []
      let match: RegExpExecArray | null
      let guard = 0
      while ((match = re.exec(input)) && guard++ < 20000) {
        found.push(match[1] ?? match[0])
        if (match[0] === '') re.lastIndex++
      }
      return { matches: found, error: '' }
    } catch (exception) {
      return { matches: [] as string[], error: exception instanceof Error ? exception.message : '正则无效' }
    }
  }, [input, source, flags, presetValue])

  const list = unique ? Array.from(new Set(matches)) : matches
  const output = list.join('\n')

  return (
    <ToolLayout
      title="正则批量提取"
      description="从日志、聊天记录、网页源码里批量捞出邮箱、手机号、链接等；自定义正则时优先取第一个捕获组"
    >
      <Panel
        title="规则"
        action={
          <Button variant="ghost" onClick={() => setInput(SAMPLE)}>
            填入示例文本
          </Button>
        }
      >
        <div className={styles.form}>
          <Select
            value={presetValue}
            onChange={setPresetValue}
            ariaLabel="提取规则"
            options={PRESETS.map((item) => ({ value: item.value, label: item.label }))}
          />
          {presetValue === 'custom' && (
            <>
              <Input value={custom} onChange={setCustom} placeholder="如 /item-(\d+)/g 或 \d{4}" ariaLabel="自定义正则" />
              <Input value={flags} onChange={setFlags} placeholder="flags，如 gim" ariaLabel="正则 flags" />
            </>
          )}
        </div>
        {presetValue === 'custom' ? (
          <p className={styles.note}>支持直接写 <code>/pattern/flags</code> 形式，也支持只写 pattern；有捕获组时取第 1 组。</p>
        ) : (
          <p className={styles.note}>
            当前正则：<code>{preset.pattern}</code>
          </p>
        )}
        <div className={styles.options}>
          <label className={styles.checkbox}>
            <input type="checkbox" checked={unique} onChange={(event) => setUnique(event.target.checked)} />
            结果去重
          </label>
        </div>
      </Panel>

      <Panel title="待处理文本">
        <TextBox value={input} onChange={setInput} rows={8} placeholder="粘贴需要提取的文本…" />
      </Panel>

      <Panel
        title="提取结果"
        action={
          <div className="row">
            <span className="chip">
              命中 {matches.length} 处{unique ? ` / 去重后 ${list.length}` : ''}
            </span>
            <Button
              disabled={!output}
              onClick={async () => {
                if (await copyText(output)) toast('已复制提取结果', 'success')
                else toast('复制失败', 'error')
              }}
            >
              复制
            </Button>
          </div>
        }
      >
        {error ? (
          <div className={styles.error}>正则编译失败：{error}</div>
        ) : (
          <>
            <ResultBox value={output} rows={8} placeholder="匹配到的内容会一行一条显示在这里…" />
            {list.length > 0 && (
              <div className={styles.chips}>
                {list.slice(0, 60).map((item, index) => (
                  <span key={`${item}-${index}`} className="chip">{item}</span>
                ))}
                {list.length > 60 && <span className="faint" style={{ fontSize: 12 }}>仅展示前 60 条</span>}
              </div>
            )}
          </>
        )}
      </Panel>
    </ToolLayout>
  )
}
