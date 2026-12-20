import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const BOM_UTF8 = '\uFEFF'
const BOM_UTF16LE = '\uFFFE'
const BOM_UTF16BE = '\uFEFF\uFFFE'

export default function TextBomTool() {
  const [text, setText] = useState('正常文本，不带 BOM。')
  const [detail, setDetail] = useState('')
  const toast = useToast()

  const detection = useMemo(() => {
    if (text.startsWith(BOM_UTF8)) {
      // 需要区分 UTF-16BE 的两个字符与 UTF-8 的单个 U+FEFF
      if (text.startsWith(BOM_UTF16BE)) return { type: 'UTF-16BE', offset: 2, note: '两个字符 U+FEFF U+FFFE' }
      return { type: 'UTF-8', offset: 1, note: '单个字符 U+FEFF（字节 EF BB BF）' }
    }
    if (text.startsWith(BOM_UTF16LE)) return { type: 'UTF-16LE', offset: 1, note: '单个字符 U+FFFE（字节 FF FE）' }
    const codes = [...text.slice(0, 4)].map(char => char.codePointAt(0) ?? 0)
    if (codes.length > 0 && codes.every(code => code !== 0xfeff && code < 0x100)) {
      return { type: '无 BOM', offset: 0, note: '首字符不是 BOM，UTF-8 无 BOM 也很常见' }
    }
    return { type: '无 BOM', offset: 0, note: '首字符不是 BOM' }
  }, [text])

  const add = () => {
    if (detection.offset > 0) {
      toast('已经带 BOM 了', 'info')
      return
    }
    setText(BOM_UTF8 + text)
    setDetail('已在开头加入 U+FEFF（UTF-8 BOM）')
  }

  const remove = () => {
    if (detection.offset === 0) {
      toast('没有 BOM 可去', 'info')
      return
    }
    setText(text.slice(detection.offset))
    setDetail(`已去掉 ${detection.type} BOM`)
  }

  const report = useMemo(() => {
    const lines: string[] = []
    lines.push(`检测结果：${detection.type}`)
    lines.push(`说明：${detection.note}`)
    lines.push(`首字符码点：${[...text.slice(0, 2)].map(char => 'U+' + (char.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0')).join(' ') || '（空）'}`)
    lines.push(`文本长度：${text.length} 字符，${new Blob([text]).size} 字节（UTF-8）`)
    if (detail) lines.push('')
    lines.push(detail || '尚未修改')
    return lines.join('\n')
  }, [detection, text, detail])

  return (
    <ToolLayout
      title="BOM 检测与增删"
      description="文件开头多出的 `﻿` 常让 JSON.parse 报错、PHP header 报 headers already sent。这里检测并去掉 BOM，也能主动加上。"
    >
      <Panel title="文本">
        <TextBox value={text} onChange={value => { setText(value); setDetail('') }} rows={8} />
        <div className="row" style={{ marginTop: 12, gap: 10, flexWrap: 'wrap' }}>
          <span className={detection.offset > 0 ? 'chip' : 'chip chip-ok'}>{detection.type}</span>
          <Button variant="ghost" onClick={add}>加 UTF-8 BOM</Button>
          <Button variant="ghost" onClick={remove} disabled={detection.offset === 0}>去掉 BOM</Button>
        </div>
      </Panel>

      <Panel
        title="检测报告"
        action={
          <Button
            onClick={() => {
              void copyText(report)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={report} rows={9} />
      </Panel>

      <Panel title="BOM 对照">
        <table className="data-table">
          <thead>
            <tr>
              <th>编码</th>
              <th>字节</th>
              <th>说明</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>UTF-8</td><td className="mono">EF BB BF</td><td>Windows 记事本另存常带，JSON / PHP 最容易被它坑</td></tr>
            <tr><td>UTF-16LE</td><td className="mono">FF FE</td><td>Windows 内部字符串常见</td></tr>
            <tr><td>UTF-16BE</td><td className="mono">FE FF</td><td>Java、部分网络协议</td></tr>
          </tbody>
        </table>
        <div className="faint" style={{ marginTop: 10 }}>
          提示：这个工具处理的是已解码的字符串，页面里只能看到 U+FEFF 字符本身；真实文件的字节级增删请用编辑器或 `sed -i '1s/^\xEF\xBB\xBF//'`。
        </div>
      </Panel>
    </ToolLayout>
  )
}

