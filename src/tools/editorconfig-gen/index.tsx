import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Select } from '../../shared/components/Controls'

export default function EditorconfigGenTool() {
  const [charset, setCharset] = useState('utf-8')
  const [indentStyle, setIndentStyle] = useState('space')
  const [indentSize, setIndentSize] = useState('2')
  const [endOfLine, setEndOfLine] = useState('lf')
  const [finalNewline, setFinalNewline] = useState('true')
  const [trimSpace, setTrimSpace] = useState('true')
  const [maxLine, setMaxLine] = useState('120')
  const [withMarkdown, setWithMarkdown] = useState('yes')
  const [withMakefile, setWithMakefile] = useState('yes')
  const [withWindows, setWithWindows] = useState('yes')

  const output = useMemo(() => {
    const size = Math.max(1, Math.min(8, Number(indentSize) || 2))
    const lines: string[] = [
      '# 由 ToolHub 生成 · 编辑器统一格式约定',
      'root = true',
      '',
      '[*]',
      `charset = ${charset}`,
      `end_of_line = ${endOfLine}`,
      `indent_style = ${indentStyle}`,
      `indent_size = ${size}`,
      `insert_final_newline = ${finalNewline}`,
      `trim_trailing_whitespace = ${trimSpace}`,
    ]
    const width = Number(maxLine)
    if (width > 0) lines.push(`max_line_length = ${Math.max(40, Math.min(300, width))}`)

    if (withMarkdown === 'yes') {
      lines.push(
        '',
        '# Markdown 里行尾两个空格表示硬换行，不能删',
        '[*.md]',
        'trim_trailing_whitespace = false',
        'max_line_length = off',
      )
    }
    if (withMakefile === 'yes') {
      lines.push('', '# Makefile 必须用 Tab', '[Makefile]', 'indent_style = tab', '[*.mk]', 'indent_style = tab')
    }
    if (withWindows === 'yes') {
      lines.push(
        '',
        '# Windows 脚本保持 CRLF，否则某些 .bat 会解析失败',
        '[*.{bat,cmd,ps1}]',
        'end_of_line = crlf',
        '',
        '[*.{yml,yaml,json}]',
        'indent_size = 2',
      )
    }
    return lines.join('\n')
  }, [charset, indentStyle, indentSize, endOfLine, finalNewline, trimSpace, maxLine, withMarkdown, withMakefile, withWindows])

  return (
    <ToolLayout
      title=".editorconfig 生成"
      description="一份配置让 VS Code、IDEA、Vim 都按同一套缩进与换行规则走，减少「整个文件都变了」的假 diff"
    >
      <Panel title="通用规则">
        <div className="grid2">
          <Field label="字符编码">
            <Select
              value={charset}
              onChange={setCharset}
              options={[
                { value: 'utf-8', label: 'utf-8' },
                { value: 'utf-8-bom', label: 'utf-8-bom' },
                { value: 'latin1', label: 'latin1' },
              ]}
            />
          </Field>
          <Field label="换行符">
            <Select
              value={endOfLine}
              onChange={setEndOfLine}
              options={[
                { value: 'lf', label: 'lf（Unix / Git 推荐）' },
                { value: 'crlf', label: 'crlf（Windows）' },
                { value: 'cr', label: 'cr（老 Mac，几乎不用）' },
              ]}
            />
          </Field>
        </div>
        <div className="grid2">
          <Field label="缩进方式">
            <Select
              value={indentStyle}
              onChange={setIndentStyle}
              options={[
                { value: 'space', label: '空格' },
                { value: 'tab', label: 'Tab' },
              ]}
            />
          </Field>
          <Field label="缩进宽度">
            <Input value={indentSize} onChange={setIndentSize} type="number" min={1} max={8} />
          </Field>
        </div>
        <div className="grid2">
          <Field label="文件末尾保留空行">
            <Select
              value={finalNewline}
              onChange={setFinalNewline}
              options={[
                { value: 'true', label: 'true（推荐）' },
                { value: 'false', label: 'false' },
              ]}
            />
          </Field>
          <Field label="删除行尾空格">
            <Select
              value={trimSpace}
              onChange={setTrimSpace}
              options={[
                { value: 'true', label: 'true（推荐）' },
                { value: 'false', label: 'false' },
              ]}
            />
          </Field>
        </div>
        <Field label="最大行宽" hint="0 表示不限制">
          <Input value={maxLine} onChange={setMaxLine} type="number" min={0} max={300} />
        </Field>
      </Panel>

      <Panel title="特殊文件覆盖">
        <div className="grid2">
          <Field label="Markdown" hint="保留行尾空格以支持硬换行">
            <Select
              value={withMarkdown}
              onChange={setWithMarkdown}
              options={[
                { value: 'yes', label: '加入 [*.md] 规则' },
                { value: 'no', label: '不需要' },
              ]}
            />
          </Field>
          <Field label="Makefile" hint="Makefile 必须用 Tab 缩进">
            <Select
              value={withMakefile}
              onChange={setWithMakefile}
              options={[
                { value: 'yes', label: '加入 Tab 规则' },
                { value: 'no', label: '不需要' },
              ]}
            />
          </Field>
        </div>
        <Field label="Windows 脚本与 YAML">
          <Select
            value={withWindows}
            onChange={setWithWindows}
            options={[
              { value: 'yes', label: '加入 .bat / .ps1 的 CRLF 与 YAML 缩进' },
              { value: 'no', label: '不需要' },
            ]}
          />
        </Field>
      </Panel>

      <Panel title=".editorconfig">
        <ResultBox value={output} rows={20} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>`root = true` 要放在最上面，阻止编辑器继续往上找父目录的配置。</li>
          <li>`.editorconfig` 只影响「怎么写」，不做格式化；真正的排版仍由 Prettier / ESLint 负责。</li>
          <li>Windows 团队协作时把换行统一成 `lf`，并在 Git 里配 `core.autocrlf=input`，可以避免大量空 diff。</li>
          <li>VS Code 需要装 EditorConfig 扩展（IDEA 与 Vim 原生支持）才会生效。</li>
          <li>`max_line_length` 只是提示，多数格式化工具不读它，实际折行宽度以 Prettier 的 `printWidth` 为准。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
