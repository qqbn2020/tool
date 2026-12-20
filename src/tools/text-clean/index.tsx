import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const SAMPLE = `  这是   一段   多余空格  的文本

（注意：空行和零宽字符​也会被处理）  
<div>还有 HTML 标签</div> 访问 https://example.com 了解详情 🎉`

interface Rule {
  key: string
  label: string
  hint: string
  run: (text: string) => string
}

const RULES: Rule[] = [
  {
    key: 'trim',
    label: '去每行首尾空白',
    hint: '半角与全角空格、制表符',
    run: text => text.replace(/^[\s\u3000]+|[\s\u3000]+$/gm, ''),
  },
  {
    key: 'spaces',
    label: '合并连续空格',
    hint: '把多个空格压成一个，全角空格按空格处理',
    run: text => text.replace(/\u3000/g, ' ').replace(/ {2,}/g, ' ').replace(/[ \t]{2,}/g, ' '),
  },
  {
    key: 'blank',
    label: '合并连续空行',
    hint: '多个空行压成一个',
    run: text => text.replace(/\n{3,}/g, '\n\n'),
  },
  {
    key: 'noblank',
    label: '删除所有空行',
    hint: '去掉纯空白行',
    run: text => text.replace(/^[ \t]*\n/gm, ''),
  },
  {
    key: 'html',
    label: '去 HTML 标签',
    hint: '保留标签内文字',
    run: text => text.replace(/<[^>]+>/g, ''),
  },
  {
    key: 'script',
    label: '去 script / style 整块',
    hint: '连同内容一并删除',
    run: text => text.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ''),
  },
  {
    key: 'url',
    label: '去网址',
    hint: 'http / https / www 开头',
    run: text => text.replace(/https?:\/\/\S+|www\.\S+/gi, ''),
  },
  {
    key: 'email',
    label: '去邮箱',
    hint: '形如 name@example.com',
    run: text => text.replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, ''),
  },
  {
    key: 'zero',
    label: '去零宽与不可见字符',
    hint: '零宽空格、BOM、软连字符、方向控制符',
    run: text => text.replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u00AD]/g, ''),
  },
  {
    key: 'control',
    label: '去控制字符',
    hint: '保留换行与制表符',
    run: text => text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ''),
  },
  {
    key: 'emoji',
    label: '去表情符号',
    hint: '按码点范围剔除 emoji 与变体选择符',
    run: text =>
      text.replace(
        /[\u{1F300}-\u{1FAFF}\u{1F000}-\u{1F2FF}\u{2600}-\u{27BF}\u{FE0F}\u{1F1E6}-\u{1F1FF}]/gu,
        '',
      ),
  },
  {
    key: 'punct',
    label: '合并重复标点',
    hint: '!!! → !，。。。→ 。',
    run: text => text.replace(/([!?！？。，,.])\1+/g, '$1'),
  },
  {
    key: 'fullpunct',
    label: '标点转中文全角',
    hint: '英文逗号句号问号感叹号转全角',
    run: text => text.replace(/,/g, '，').replace(/!/g, '！').replace(/\?/g, '？'),
  },
  {
    key: 'cronly',
    label: '统一换行为 \\n',
    hint: 'Windows 的 CRLF 转成 LF',
    run: text => text.replace(/\r\n?/g, '\n'),
  },
]

export default function TextCleanTool() {
  const [text, setText] = useState(SAMPLE)
  const [enabled, setEnabled] = useState<string[]>(['trim', 'spaces', 'blank', 'html', 'zero', 'control', 'cronly'])
  const toast = useToast()

  const output = useMemo(() => {
    let result = text
    for (const rule of RULES) {
      if (!enabled.includes(rule.key)) continue
      result = rule.run(result)
    }
    return result
  }, [text, enabled])

  const stats = useMemo(() => {
    const before = text.length
    const after = output.length
    return {
      before,
      after,
      diff: before - after,
      percent: before === 0 ? 0 : Math.round(((before - after) / before) * 1000) / 10,
    }
  }, [text, output])

  const toggle = (key: string) => {
    setEnabled(prev => (prev.includes(key) ? prev.filter(item => item !== key) : [...prev, key]))
  }

  return (
    <ToolLayout description="按需勾选清洗规则，实时得到干净文本；适合处理从网页、PDF 或聊天记录里复制来的杂乱内容。">
      <Panel title="规则" action={<Button variant="ghost" onClick={() => setEnabled(RULES.map(rule => rule.key))}>全选</Button>}>
        <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
          {RULES.map(rule => (
            <label
              key={rule.key}
              className={enabled.includes(rule.key) ? 'chip chip-ok' : 'chip'}
              style={{ cursor: 'pointer' }}
              title={rule.hint}
            >
              <input
                type="checkbox"
                checked={enabled.includes(rule.key)}
                onChange={() => toggle(rule.key)}
                style={{ marginRight: 6 }}
              />
              {rule.label}
            </label>
          ))}
        </div>
      </Panel>

      <Panel title="原文">
        <TextBox value={text} onChange={setText} rows={8} />
      </Panel>

      <Panel
        title="清洗后"
        action={
          <Button
            onClick={() => {
              void copyText(output)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={output} rows={8} />
        <div className="faint" style={{ marginTop: 8 }}>
          原 {stats.before} 字符 → 现 {stats.after} 字符，减少 {stats.diff} 个（{stats.percent}%）
        </div>
      </Panel>
    </ToolLayout>
  )
}
