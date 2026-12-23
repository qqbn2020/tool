import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, Field, Select } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { formatFileSize } from '../../shared/lib/file-size'
import { downloadBlob } from '../../shared/lib/file-crypto'
import { readParquet, type PreviewResult } from './parquet'

const toCell = (value: unknown): string => {
  if (value === null || value === undefined) return ''
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return String(value)
}

const csvEscape = (value: string) => (/[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value)

export default function ParquetPreviewTool() {
  const [file, setFile] = useState<File | null>(null)
  const [meta, setMeta] = useState('')
  const [limit, setLimit] = useState('100')
  const [result, setResult] = useState<PreviewResult | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const toast = useToast()

  const load = async (files: File[]) => {
    const picked = files[0]
    if (!picked) return
    setBusy(true)
    setError('')
    setResult(null)
    try {
      const buffer = new Uint8Array(await picked.arrayBuffer())
      if (buffer.length > 200 * 1024 * 1024) {
        throw new Error('文件超过 200MB，浏览器端预览会占用过多内存，请先用 pyarrow 切片')
      }
      const parsed = await readParquet(buffer, Number(limit))
      setFile(picked)
      setMeta(`${buffer.length.toLocaleString()} 字节 · ${formatFileSize(picked.size)}`)
      setResult(parsed)
      toast(`解析成功：${parsed.numRows.toLocaleString()} 行`, 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : '解析失败，文件可能损坏或使用了不支持的编码')
    } finally {
      setBusy(false)
    }
  }

  const exportCsv = () => {
    if (!result || !result.rows.length) return
    const lines = [result.columns.map((column) => csvEscape(column.name)).join(',')]
    result.rows.forEach((row) => {
      lines.push(row.map((cell) => csvEscape(toCell(cell))).join(','))
    })
    const name = (file?.name ?? 'preview').replace(/\.parquet$/i, '')
    downloadBlob(new Blob([`\ufeff${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8' }), `${name}-预览.csv`)
    toast('已导出 CSV', 'success')
  }

  return (
    <ToolLayout title="Parquet 预览（本地解析）" description="零依赖自研读取器：直接解析 Parquet footer、解压 Snappy/GZIP、解码字典编码，表格预览前若干行">
      <Panel title="选择文件">
        <FilePicker
          accept=".parquet,application/octet-stream"
          iconName="database"
          label="选择 .parquet 文件"
          hint="不上传、不联网，全部在本地解析"
          fileName={file?.name}
          fileMeta={meta || undefined}
          busy={busy}
          onFiles={(files) => void load(files)}
        />
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="预览行数">
            <Select
              value={limit}
              onChange={setLimit}
              options={[
                { value: '50', label: '50 行' },
                { value: '100', label: '100 行' },
                { value: '200', label: '200 行' },
                { value: '500', label: '500 行' },
              ]}
            />
          </Field>
          <Field label="导出">
            <div className="row">
              <Button variant="ghost" onClick={exportCsv} disabled={!result || !result.rows.length}>导出预览为 CSV</Button>
            </div>
          </Field>
        </div>
        {busy && <div className="faint" style={{ marginTop: 10, fontSize: 12 }}>解析中，大文件需要几秒…</div>}
        {error && <div style={{ marginTop: 10, fontSize: 12, color: 'var(--danger)' }}>{error}</div>}
      </Panel>

      {result && (
        <>
          <Panel title="文件概况">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
              <span className="chip">总行数 {result.numRows.toLocaleString()}</span>
              <span className="chip">行组 {result.rowGroups}</span>
              <span className="chip">列数 {result.columns.length}</span>
              <span className="chip">{result.truncated ? `仅预览前 ${result.rows.length} 行` : '完整预览'}</span>
              {result.createdBy && <span className="chip">写出工具 {result.createdBy}</span>}
              {result.createdAt && <span className="chip">创建时间 {result.createdAt}</span>}
            </div>
            {result.notes.length > 0 && (
              <ul className="faint" style={{ marginTop: 10, paddingLeft: 18, fontSize: 12, lineHeight: 1.8 }}>
                {result.notes.slice(0, 8).map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Schema">
            <div style={{ overflowX: 'auto' }}>
              <table className="mono" style={{ borderCollapse: 'collapse', fontSize: 12, minWidth: 480 }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left', padding: '6px 10px', borderBottom: '1px solid var(--border)' }}>#</th>
                    <th style={{ textAlign: 'left', padding: '6px 10px', borderBottom: '1px solid var(--border)' }}>列名</th>
                    <th style={{ textAlign: 'left', padding: '6px 10px', borderBottom: '1px solid var(--border)' }}>物理类型</th>
                    <th style={{ textAlign: 'left', padding: '6px 10px', borderBottom: '1px solid var(--border)' }}>逻辑类型</th>
                    <th style={{ textAlign: 'left', padding: '6px 10px', borderBottom: '1px solid var(--border)' }}>可空</th>
                    <th style={{ textAlign: 'left', padding: '6px 10px', borderBottom: '1px solid var(--border)' }}>压缩</th>
                  </tr>
                </thead>
                <tbody>
                  {result.columns.map((column, index) => (
                    <tr key={`${column.name}-${index}`}>
                      <td style={{ padding: '6px 10px', color: 'var(--text-faint, #888)' }}>{index + 1}</td>
                      <td style={{ padding: '6px 10px' }}>{column.name}</td>
                      <td style={{ padding: '6px 10px' }}>{column.type}</td>
                      <td style={{ padding: '6px 10px' }}>{column.converted || '—'}</td>
                      <td style={{ padding: '6px 10px' }}>{column.optional ? '可空' : '必填'}</td>
                      <td style={{ padding: '6px 10px' }}>{column.codec || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title="数据预览" action={<Button variant="ghost" onClick={exportCsv} disabled={!result.rows.length}>导出 CSV</Button>}>
            {result.rows.length === 0 ? (
              <div className="faint" style={{ fontSize: 13 }}>文件里没有可显示的行（可能全部为空值或只有元数据）</div>
            ) : (
              <div style={{ overflowX: 'auto', maxHeight: 480 }}>
                <table className="mono" style={{ borderCollapse: 'collapse', fontSize: 12 }}>
                  <thead>
                    <tr>
                      <th style={{ position: 'sticky', top: 0, background: 'var(--surface, #fff)', textAlign: 'right', padding: '6px 10px', borderBottom: '1px solid var(--border)' }}>#</th>
                      {result.columns.map((column, index) => (
                        <th
                          key={`h-${column.name}-${index}`}
                          style={{ position: 'sticky', top: 0, background: 'var(--surface, #fff)', textAlign: 'left', padding: '6px 10px', borderBottom: '1px solid var(--border)', whiteSpace: 'nowrap' }}
                        >
                          {column.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.rows.map((row, rowIndex) => (
                      <tr key={`row-${rowIndex}`}>
                        <td style={{ padding: '4px 10px', textAlign: 'right', color: 'var(--text-faint, #888)' }}>{rowIndex + 1}</td>
                        {row.map((cell, cellIndex) => (
                          <td key={`cell-${rowIndex}-${cellIndex}`} style={{ padding: '4px 10px', whiteSpace: 'nowrap', maxWidth: 320, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {cell === null || cell === undefined ? <span className="faint">null</span> : toCell(cell)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </>
      )}

      <Panel title="支持范围与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>支持：flat schema、可选字段（OPTIONAL）、PLAIN / 字典 / RLE / DELTA_BINARY_PACKED / DELTA_LENGTH_BYTE_ARRAY / DELTA_BYTE_ARRAY / BYTE_STREAM_SPLIT 编码、UNCOMPRESSED / SNAPPY / GZIP、DataPage V1 与 V2，物理类型 BOOLEAN / INT32 / INT64 / INT96 / FLOAT / DOUBLE / BYTE_ARRAY / FIXED_LEN_BYTE_ARRAY。</li>
          <li>不支持（会明确报错而不是给出错误数据）：嵌套 struct / list / map、REPEATED 数组列、ZSTD / LZ4 / BROTLI / LZO 压缩、列数据外置到其他文件。</li>
          <li>遇到不支持的压缩时，用 <span className="mono">pyarrow</span> 重写一遍即可：<span className="mono">pq.write_table(pq.read_table(f), 'out.parquet', compression='snappy')</span>。</li>
          <li>只解析前若干行用于预览，超大文件请在桌面端用 DuckDB / pandas 处理。</li>
          <li>UTF8 逻辑类型会解码为文本，DATE / TIMESTAMP / DECIMAL 会转换为可读格式，其余二进制显示为字节序列。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
