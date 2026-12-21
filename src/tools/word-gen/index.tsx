import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Input, TextBox } from '../../shared/components/Controls'
import { downloadBlob } from '../../shared/lib/file-crypto'
import { useToast } from '../../shared/components/Toast'

export default function WordGenTool() {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const toast = useToast()

  const generate = async () => {
    if (!content.trim()) {
      setError('请输入正文内容')
      return
    }
    setBusy(true)
    setError('')
    try {
      const { Document, Paragraph, Packer, HeadingLevel, TextRun } = await import('docx')
      const children: any[] = []
      if (title.trim()) {
        children.push(new Paragraph({
          text: title.trim(),
          heading: HeadingLevel.HEADING_1,
        }))
      }
      for (const line of content.split(/\r?\n/)) {
        children.push(new Paragraph({
          children: [new TextRun(line || ' ')],
        }))
      }
      const doc = new Document({ sections: [{ children }] })
      const blob = await Packer.toBlob(doc)
      downloadBlob(blob, `${title.trim() || 'document'}.docx`)
      toast('Word 文档已生成', 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成失败')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolLayout title="文本生成 Word" description="把标题与正文生成 .docx 文档，每个换行对应一个段落。使用 docx 库在本地生成，内容不上传">
      <Panel title="文档内容">
        <div style={{ marginBottom: 10 }}>
          <Input value={title} onChange={setTitle} placeholder="文档标题（可选）" />
        </div>
        <TextBox value={content} onChange={setContent} rows={12} placeholder="输入正文，每行一个段落…" mono={false} />
        <div style={{ marginTop: 12 }}>
          <Button onClick={() => void generate()} disabled={busy || !content.trim()}>
            {busy ? '生成中…' : '生成并下载 .docx'}
          </Button>
        </div>
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      </Panel>
    </ToolLayout>
  )
}
