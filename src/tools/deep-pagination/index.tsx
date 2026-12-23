import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { analyzePagination } from './pagination'

const LEVEL_COLOR: Record<string, string> = {
  无压力: '#15803d',
  开始变慢: '#b45309',
  明显变慢: '#ea580c',
  必须改写: '#dc2626',
}

export default function DeepPaginationTool() {
  const [table, setTable] = useState('orders')
  const [keyColumn, setKeyColumn] = useState('id')
  const [totalRows, setTotalRows] = useState('2000000')
  const [pageSize, setPageSize] = useState('20')
  const [page, setPage] = useState('5000')
  const [rowBytes, setRowBytes] = useState('400')
  const toast = useToast()

  const result = useMemo(() => {
    try {
      return {
        ok: true as const,
        data: analyzePagination({
          totalRows: Number(totalRows),
          pageSize: Number(pageSize),
          page: Number(page),
          keyColumn,
          table,
          rowBytes: Number(rowBytes),
        }),
      }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '计算失败' }
    }
  }, [totalRows, pageSize, page, keyColumn, table, rowBytes])

  const copy = async (text: string) => {
    const ok = await copyText(text)
    toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error')
  }

  return (
    <ToolLayout title="MySQL 深翻页改写" description="第 5000 页到底扫了多少行？顺手生成游标分页与延迟关联的改写 SQL">
      <Panel title="参数">
        <div className="grid2">
          <Field label="表名">
            <Input value={table} onChange={setTable} ariaLabel="表名" />
          </Field>
          <Field label="主键 / 排序列">
            <Input value={keyColumn} onChange={setKeyColumn} ariaLabel="排序列" />
          </Field>
          <Field label="总行数">
            <Input value={totalRows} onChange={setTotalRows} ariaLabel="总行数" />
          </Field>
          <Field label="每页条数">
            <Input value={pageSize} onChange={setPageSize} ariaLabel="每页条数" />
          </Field>
          <Field label="目标页码">
            <Input value={page} onChange={setPage} ariaLabel="页码" />
          </Field>
          <Field label="单行宽度（字节）" hint="用于估算回表量">
            <Input value={rowBytes} onChange={setRowBytes} ariaLabel="单行宽度" />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="这一页的代价">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span className="chip" style={{ color: '#fff', background: LEVEL_COLOR[result.data.level], border: 'none' }}>
                {result.data.level}
              </span>
              <span className="chip">OFFSET {result.data.offset.toLocaleString()}</span>
              <span className="chip chip-warn">实际扫描 {result.data.scannedRows.toLocaleString()} 行</span>
              <span className="chip">占全表 {result.data.pageRatio}%</span>
              <span className="chip">粗略耗时 ≈ {result.data.estimatedMs} ms</span>
            </div>
            <div className="faint" style={{ fontSize: 13, lineHeight: 1.9 }}>
              共 {result.data.pages.toLocaleString()} 页。MySQL 会先按索引扫到第 {result.data.scannedRows.toLocaleString()} 行，
              再把前 {result.data.offset.toLocaleString()} 行丢掉——翻得越深，丢的越多，耗时线性上升。
            </div>
          </Panel>

          <Panel title="改写建议">
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
              {result.data.rewriteAdvice.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            {result.data.warnings.length > 0 && (
              <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
                {result.data.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}
          </Panel>

          {result.data.sql.map((snippet) => (
            <Panel
              key={snippet.label}
              title={snippet.label}
              action={<Button variant="ghost" onClick={() => void copy(snippet.code)}>复制 SQL</Button>}
            >
              <ResultBox value={snippet.code} rows={10} />
              <div className="faint" style={{ fontSize: 12, marginTop: 6 }}>{snippet.note}</div>
            </Panel>
          ))}
        </>
      ) : (
        <Panel title="计算失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>扫描行数按「OFFSET + 每页条数」估算，前提是 ORDER BY 能走索引；如果排序字段没索引，实际是全表扫 + filesort，代价高得多。</li>
          <li>耗时按每行 0.6 微秒粗算（索引遍历，不含回表与磁盘 IO），只用于判断量级，不是基准测试结果。</li>
          <li>游标分页要求排序键唯一；用 <span className="mono">(created_at, id)</span> 这类复合键时，WHERE 要写成 <span className="mono">(created_at, id) &lt; (:t, :i)</span> 或展开比较。</li>
          <li>延迟关联适合「表宽、只查少数列」的场景；如果查询列本身就在索引里，直接覆盖索引即可。</li>
          <li>不解析你的真实 SQL，也不生成带 WHERE 条件的完整改写语句——把条件补进模板即可。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
