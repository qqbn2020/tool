import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './template.module.css'

const SAMPLE = `你好，{{姓名}}！
你报名的「{{课程}}」将于 {{日期}} 开课，请提前 10 分钟到场。
如需改期，请回复本消息。`

function parseVars(template: string): string[] {
  const found: string[] = []
  const re = /\{\{\s*([^{}]+?)\s*\}\}/g
  let match: RegExpExecArray | null
  while ((match = re.exec(template))) {
    const name = match[1].trim()
    if (!found.includes(name)) found.push(name)
  }
  return found
}

function render(template: string, values: Record<string, string>): string {
  return template.replace(/\{\{\s*([^{}]+?)\s*\}\}/g, (all, rawName: string) => {
    const name = rawName.trim()
    const value = values[name]
    return value && value.trim() ? value : all
  })
}

export default function TemplateTool() {
  const [template, setTemplate] = useState(SAMPLE)
  const [values, setValues] = useState<Record<string, string>>({})
  const [batch, setBatch] = useState(true)
  const toast = useToast()

  const vars = useMemo(() => parseVars(template), [template])
  const missing = vars.filter((name) => !(values[name] ?? '').trim())

  const output = useMemo(() => {
    if (!template.trim()) return ''
    if (!batch) return render(template, values)

    const lineMap: Record<string, string[]> = {}
    let maxLines = 1
    for (const name of vars) {
      const lines = (values[name] ?? '').split('\n')
      lineMap[name] = lines
      maxLines = Math.max(maxLines, lines.filter((line) => line.trim()).length || 1)
    }
    if (maxLines <= 1) return render(template, values)

    const blocks: string[] = []
    for (let index = 0; index < maxLines; index++) {
      const scoped: Record<string, string> = {}
      for (const name of vars) {
        scoped[name] = (lineMap[name][index] ?? '').trim()
      }
      const text = render(template, scoped)
      if (Object.values(scoped).some(Boolean) || !blocks.length) blocks.push(text)
    }
    return blocks.join(`\n\n${'-'.repeat(12)}\n\n`)
  }, [template, values, batch, vars])

  const blocks = output ? output.split('-'.repeat(12)).length : 0

  return (
    <ToolLayout
      title="文本模板填充"
      description="把 {{姓名}} 这类占位符批量替换成实际值；某个变量填多行时，会按行生成多份文案"
    >
      <Panel
        title="模板"
        action={
          <div className="row">
            <Button variant="ghost" onClick={() => setTemplate(SAMPLE)}>
              填入示例
            </Button>
            <Button variant="ghost" onClick={() => setTemplate('')}>
              清空
            </Button>
          </div>
        }
      >
        <TextBox value={template} onChange={setTemplate} rows={7} placeholder="用 {{变量名}} 标记占位符…" />
        <div className={styles.hint}>
          {vars.length > 0 ? (
            <>
              检测到 <b>{vars.length}</b> 个变量：{vars.map((name) => <span key={name} className="chip">{`{{${name}}}`}</span>)}
            </>
          ) : (
            '还没有占位符，用 {{变量名}} 的写法插入变量'
          )}
        </div>
      </Panel>

      {vars.length > 0 && (
        <Panel
          title="变量取值"
          action={
            <span className="faint" style={{ fontSize: 12 }}>
              每个变量可填多行，行号相同的值会组成同一份文案
            </span>
          }
        >
          <div className={styles.vars}>
            {vars.map((name) => (
              <div key={name} className={styles.varItem}>
                <span className={styles.varName}>{name}</span>
                <TextBox
                  value={values[name] ?? ''}
                  onChange={(value) => setValues((prev) => ({ ...prev, [name]: value }))}
                  rows={1}
                  placeholder={`${name} 的值，可写多行`}
                />
              </div>
            ))}
          </div>
          <div className={styles.toggleRow}>
            <label className={styles.checkbox}>
              <input type="checkbox" checked={batch} onChange={(event) => setBatch(event.target.checked)} />
              多行值按行批量生成
            </label>
            <Button variant="ghost" onClick={() => setValues({})}>
              清空取值
            </Button>
          </div>
          {missing.length > 0 && (
            <div className={styles.warn}>
              还有 {missing.length} 个变量没有填值，输出里会保留占位符原样：{missing.join('、')}
            </div>
          )}
        </Panel>
      )}

      <Panel
        title="生成结果"
        action={
          <div className="row">
            {output && <span className="chip">约 {output.length} 字符</span>}
            <Button
              disabled={!output}
              onClick={async () => {
                if (await copyText(output)) toast('已复制生成结果', 'success')
                else toast('复制失败', 'error')
              }}
            >
              复制
            </Button>
          </div>
        }
      >
        <ResultBox value={output} rows={10} placeholder="填充后的文案会显示在这里…" />
        {blocks > 1 && <div className={styles.hint}>已生成多份，用 12 个短横线的分隔行隔开</div>}
      </Panel>
    </ToolLayout>
  )
}
