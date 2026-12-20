import { useCallback, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Range, ResultBox, Segmented } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './lorem.module.css'

const ZH_WORDS = [
  '我们', '产品', '设计', '体验', '效率', '工作', '工具', '团队', '目标', '数据',
  '方案', '流程', '细节', '发布', '验证', '结构', '逻辑', '场景', '价值', '本地',
  '浏览', '计算', '隐私', '安全', '文档', '界面', '交互', '需求', '节奏', '习惯',
]

const EN_WORDS = [
  'lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit',
  'sed', 'do', 'eiusmod', 'tempor', 'incididunt', 'ut', 'labore', 'et', 'dolore',
  'magna', 'aliqua', 'enim', 'ad', 'minim', 'veniam', 'quis', 'nostrud',
]

type Lang = 'zh' | 'en'

function pick<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)]
}

function randomInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1))
}

function zhSentence(): string {
  const length = randomInt(8, 16)
  const words: string[] = []
  for (let index = 0; index < length; index++) words.push(pick(ZH_WORDS))
  return `${words.join('')}。`
}

function enSentence(): string {
  const length = randomInt(8, 16)
  const words: string[] = []
  for (let index = 0; index < length; index++) words.push(pick(EN_WORDS))
  const sentence = words.join(' ')
  return `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}.`
}

export default function LoremTool() {
  const [lang, setLang] = useState<Lang>('zh')
  const [paragraphs, setParagraphs] = useState(3)
  const [sentences, setSentences] = useState(4)
  const [output, setOutput] = useState('')
  const toast = useToast()

  const generate = useCallback(() => {
    const blocks: string[] = []
    for (let p = 0; p < paragraphs; p++) {
      const lines: string[] = []
      for (let s = 0; s < sentences; s++) {
        lines.push(lang === 'zh' ? zhSentence() : enSentence())
      }
      blocks.push(lines.join(lang === 'zh' ? '' : ' '))
    }
    setOutput(blocks.join('\n\n'))
  }, [lang, paragraphs, sentences])

  return (
    <ToolLayout title="占位文本生成" description="生成中英文占位段落，可调整段落数与每段句数">
      <Panel
        title="参数"
        action={
          <div className="row">
            <Button
              variant="ghost"
              onClick={() => {
                setOutput('')
              }}
            >
              清空
            </Button>
            <Button onClick={generate}>生成文本</Button>
          </div>
        }
      >
        <div className={styles.options}>
          <Field label="语言">
            <Segmented
              value={lang}
              onChange={setLang}
              options={[
                { value: 'zh', label: '中文' },
                { value: 'en', label: '英文' },
              ]}
            />
          </Field>
          <Field label={`段落数：${paragraphs}`}>
            <Range value={paragraphs} onChange={setParagraphs} min={1} max={10} ariaLabel="段落数" />
          </Field>
          <Field label={`每段句数：${sentences}`}>
            <Range value={sentences} onChange={setSentences} min={1} max={8} ariaLabel="每段句数" />
          </Field>
        </div>
      </Panel>

      <Panel
        title="生成结果"
        action={
          <div className="row">
            <Button variant="ghost" onClick={generate}>
              重新生成
            </Button>
            <Button
              disabled={!output}
              onClick={async () => {
                if (await copyText(output)) toast('已复制文本', 'success')
                else toast('复制失败', 'error')
              }}
            >
              复制
            </Button>
          </div>
        }
      >
        <ResultBox value={output} rows={14} placeholder="点击「生成文本」后显示占位内容…" />
      </Panel>
    </ToolLayout>
  )
}
