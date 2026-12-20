import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

function gb(bytes: number): string {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GB`
  return `${Math.round(bytes / 1024 ** 2)} MB`
}

export default function MysqlConfigTool() {
  const toast = useToast()
  const [ramGb, setRamGb] = useState('16')
  const [maxConn, setMaxConn] = useState('200')
  const [version, setVersion] = useState('8')
  const [workload, setWorkload] = useState('oltp')
  const [durability, setDurability] = useState('safe')

  const computed = useMemo(() => {
    const ram = (Number(ramGb) || 16) * 1024 ** 3
    const conn = Number(maxConn) || 200
    const poolRatio = workload === 'olap' ? 0.75 : 0.65
    const bufferPool = Math.floor((ram * poolRatio) / (1024 ** 2)) * 1024 ** 2
    const instances = Math.max(1, Math.min(8, Math.round(bufferPool / 1024 ** 3) || 1))
    const logFileSize = Math.min(2 * 1024 ** 3, Math.max(128 * 1024 ** 2, Math.floor(bufferPool / 4)))
    const perConn = 64 * 1024 ** 2
    const connMemory = conn * perConn
    const total = bufferPool + connMemory + 512 * 1024 ** 2
    return { ram, conn, bufferPool, instances, logFileSize, perConn, connMemory, total, fits: total <= ram * 0.85 }
  }, [ramGb, maxConn, workload])

  const output = useMemo(() => {
    const poolMb = Math.round(computed.bufferPool / 1024 ** 2)
    const logMb = Math.round(computed.logFileSize / 1024 ** 2)
    const collation = version === '8' ? 'utf8mb4_0900_ai_ci' : 'utf8mb4_general_ci'
    return `[mysqld]
# ===== 连接 =====
max_connections = ${computed.conn}
max_connect_errors = 100000
wait_timeout = 600
interactive_timeout = 600

# ===== InnoDB 内存与日志 =====
innodb_buffer_pool_size = ${poolMb}M
innodb_buffer_pool_instances = ${computed.instances}
innodb_log_file_size = ${logMb}M
innodb_log_buffer_size = 32M
innodb_flush_log_at_trx_commit = ${durability === 'safe' ? 1 : 2}
innodb_flush_method = O_DIRECT
innodb_io_capacity = 2000
innodb_io_capacity_max = 4000
innodb_read_io_threads = 8
innodb_write_io_threads = 8
innodb_file_per_table = 1

# ===== 单连接缓冲（别调太大，乘以连接数很吃内存） =====
sort_buffer_size = 2M
join_buffer_size = 4M
read_buffer_size = 1M
read_rnd_buffer_size = 512K
tmp_table_size = 64M
max_heap_table_size = 64M

# ===== 表缓存与元数据 =====
table_open_cache = ${Math.max(400, computed.conn * 4)}
table_definition_cache = ${Math.max(400, computed.conn * 2)}
open_files_limit = 65535

# ===== 字符集 =====
character-set-server = utf8mb4
collation-server = ${collation}
skip-name-resolve

# ===== 慢查询与日志 =====
slow_query_log = 1
slow_query_log_file = /var/log/mysql/slow.log
long_query_time = ${workload === 'olap' ? 2 : 1}
log_queries_not_using_indexes = 0
min_examined_row_limit = 1000

# ===== 其他 =====
sql_mode = STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION
max_allowed_packet = 64M
default_time_zone = '+08:00'
`
  }, [computed, version, workload, durability])

  return (
    <ToolLayout
      title="my.cnf 参数建议"
      description="按机器内存和连接数推算出缓冲池、日志大小与连接缓冲，附内存占用核算"
    >
      <Panel title="服务器信息">
        <div className="grid2">
          <Field label="物理内存 (GB)">
            <Input value={ramGb} onChange={setRamGb} type="number" min={1} max={512} />
          </Field>
          <Field label="最大连接数">
            <Input value={maxConn} onChange={setMaxConn} type="number" min={10} max={5000} />
          </Field>
        </div>
        <div className="grid2">
          <Field label="MySQL 版本">
            <Select
              value={version}
              onChange={setVersion}
              options={[
                { value: '8', label: 'MySQL 8.x' },
                { value: '57', label: 'MySQL 5.7' },
              ]}
            />
          </Field>
          <Field label="业务类型">
            <Select
              value={workload}
              onChange={setWorkload}
              options={[
                { value: 'oltp', label: 'OLTP 在线交易（缓冲池 65%）' },
                { value: 'olap', label: 'OLAP 分析查询（缓冲池 75%）' },
              ]}
            />
          </Field>
        </div>
        <Field label="持久性偏好">
          <Select
            value={durability}
            onChange={setDurability}
            options={[
              { value: 'safe', label: '安全优先（每次提交刷盘、不丢数据）' },
              { value: 'fast', label: '性能优先（可能丢 1 秒数据）' },
            ]}
          />
        </Field>
      </Panel>

      <Panel title="内存核算">
        <table className="data-table">
          <tbody>
            <tr>
              <th>缓冲池</th>
              <td>{gb(computed.bufferPool)}</td>
              <th>实例数</th>
              <td>{computed.instances}</td>
            </tr>
            <tr>
              <th>连接缓冲合计</th>
              <td>{gb(computed.connMemory)}</td>
              <th>估算总占用</th>
              <td>{gb(computed.total)}</td>
            </tr>
            <tr>
              <th>物理内存</th>
              <td>{gb(computed.ram)}</td>
              <th>是否安全</th>
              <td style={{ color: computed.fits ? 'var(--success)' : 'var(--danger)' }}>
                {computed.fits ? '有余量' : '偏紧，建议降连接数或缓冲池'}
              </td>
            </tr>
          </tbody>
        </table>
        <div className="faint" style={{ fontSize: 12, marginTop: 8 }}>
          按每连接约 64MB 缓冲估算；连接数很大时应配合连接池（如 ProxySQL）而不是直接调大 max_connections。
        </div>
      </Panel>

      <Panel title="my.cnf">
        <ResultBox value={output} rows={30} />
        <div className="row" style={{ marginTop: 8 }}>
          <Button
            onClick={async () => {
              const ok = await copyText(output)
              toast(ok ? '已复制配置' : '复制失败', ok ? 'success' : 'error')
            }}
          >
            复制
          </Button>
        </div>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>`innodb_buffer_pool_size` 是唯一最值得调的参数，一般给物理内存的 60%–75%，剩下留给系统与其他进程。</li>
          <li>`innodb_log_file_size` 太小会导致频繁检查点，写入抖动明显；现代 MySQL 8.0.30+ 用 `innodb_redo_log_capacity` 管理，单文件参数只影响兼容。</li>
          <li>`sort_buffer_size` 这类是「每个连接」开销，设成 64M 再乘 500 连接就会 OOM，保持 1–4M。</li>
          <li>改完用 `systemctl restart mysql`，重启前最好先 `SHOW ENGINE INNODB STATUS` 记录基线。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
