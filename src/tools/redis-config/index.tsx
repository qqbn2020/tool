import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

export default function RedisConfigTool() {
  const toast = useToast()
  const [memory, setMemory] = useState('4gb')
  const [policy, setPolicy] = useState('allkeys-lru')
  const [persistence, setPersistence] = useState('rdb')
  const [auth, setAuth] = useState('yes')
  const [bind, setBind] = useState('127.0.0.1')
  const [port, setPort] = useState('6379')
  const [databases, setDatabases] = useState('16')

  const output = useMemo(() => {
    const lines = [
      '# ===== 网络与安全 =====',
      `bind ${bind}`,
      `port ${port}`,
      'protected-mode yes',
      'tcp-backlog 511',
      'timeout 300',
      'tcp-keepalive 300',
      '',
      '# 禁用危险命令（重命名后逐条放开给运维）',
      'rename-command FLUSHALL ""',
      'rename-command FLUSHDB ""',
      'rename-command CONFIG ""',
      '',
      '# ===== 内存 =====',
      `maxmemory ${memory}`,
      `maxmemory-policy ${policy}`,
      'maxmemory-samples 5',
      'lazyfree-lazy-eviction yes',
      'lazyfree-lazy-expire yes',
      'lazyfree-lazy-server-del yes',
      '',
      '# ===== 持久化 =====',
    ]
    if (persistence === 'none') {
      lines.push('save ""', 'appendonly no')
    } else if (persistence === 'rdb') {
      lines.push('save 900 1', 'save 300 10', 'save 60 10000', 'stop-writes-on-bgsave-error yes', 'rdbcompression yes', 'rdbchecksum yes', 'appendonly no')
    } else if (persistence === 'aof') {
      lines.push('save ""', 'appendonly yes', 'appendfsync everysec', 'aof-use-rdb-preamble yes', 'auto-aof-rewrite-percentage 100', 'auto-aof-rewrite-min-size 64mb', 'no-appendfsync-on-rewrite no')
    } else {
      lines.push('save 900 1', 'save 300 10', 'appendonly yes', 'appendfsync everysec', 'aof-use-rdb-preamble yes', 'auto-aof-rewrite-percentage 100', 'auto-aof-rewrite-min-size 64mb')
    }
    lines.push(
      '',
      '# ===== 日志与慢查询 =====',
      'loglevel notice',
      'logfile /var/log/redis/redis.log',
      'slowlog-log-slower-than 10000',
      'slowlog-max-len 128',
      'latency-monitor-threshold 100',
      '',
      '# ===== 其他 =====',
      `databases ${databases}`,
      'maxclients 10000',
      'hash-max-listpack-entries 128',
      'hash-max-listpack-value 64',
      'set-max-intset-entries 512',
      'zset-max-listpack-entries 128',
    )
    if (auth === 'yes') {
      lines.push('', '# 从环境变量或配置管理工具注入，不要提交明文', 'requirepass ${REDIS_PASSWORD}', 'masterauth ${REDIS_PASSWORD}')
    }
    return lines.join('\n')
  }, [memory, policy, persistence, auth, bind, port, databases])

  return (
    <ToolLayout
      title="redis.conf 建议"
      description="按内存与持久化需求生成关键配置：淘汰策略、AOF、慢查询、危险命令封禁"
    >
      <Panel title="基础">
        <div className="grid2">
          <Field label="maxmemory" hint="留 20% 给 fork 与碎片">
            <Input value={memory} onChange={setMemory} placeholder="4gb" />
          </Field>
          <Field label="端口">
            <Input value={port} onChange={setPort} type="number" min={1024} max={65535} />
          </Field>
        </div>
        <div className="grid2">
          <Field label="绑定地址">
            <Input value={bind} onChange={setBind} placeholder="127.0.0.1" />
          </Field>
          <Field label="库数量">
            <Input value={databases} onChange={setDatabases} type="number" min={1} max={256} />
          </Field>
        </div>
        <div className="grid2">
          <Field label="淘汰策略">
            <Select
              value={policy}
              onChange={setPolicy}
              options={[
                { value: 'allkeys-lru', label: 'allkeys-lru（纯缓存首选）' },
                { value: 'allkeys-lfu', label: 'allkeys-lfu（热点更准）' },
                { value: 'volatile-lru', label: 'volatile-lru（只淘汰设了过期时间的）' },
                { value: 'noeviction', label: 'noeviction（写满报错，队列/存储用）' },
              ]}
            />
          </Field>
          <Field label="持久化">
            <Select
              value={persistence}
              onChange={setPersistence}
              options={[
                { value: 'rdb', label: 'RDB 快照' },
                { value: 'aof', label: 'AOF 追加日志' },
                { value: 'both', label: 'RDB + AOF' },
                { value: 'none', label: '不持久化（纯缓存）' },
              ]}
            />
          </Field>
        </div>
        <Field label="启用密码">
          <Select
            value={auth}
            onChange={setAuth}
            options={[
              { value: 'yes', label: '是（requirepass 占位）' },
              { value: 'no', label: '否（仅内网、配合 ACL）' },
            ]}
          />
        </Field>
      </Panel>

      <Panel title="redis.conf">
        <ResultBox value={output} rows={32} />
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

      <Panel title="淘汰策略怎么选">
        <table className="data-table">
          <thead>
            <tr>
              <th>策略</th>
              <th>行为</th>
              <th>适用</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['noeviction', '内存满时写入直接报错', '当队列或主存储用，不能丢数据'],
              ['allkeys-lru', '淘汰最久未使用的键', '常规缓存，命中率稳'],
              ['allkeys-lfu', '淘汰访问频次最低的键', '有明显热点的缓存'],
              ['volatile-lru', '只在设了 TTL 的键里淘汰', '缓存与持久数据混存'],
              ['allkeys-random', '随机淘汰', '几乎不用，命中率差'],
            ].map(row => (
              <tr key={row[0]}>
                <td className="mono">{row[0]}</td>
                <td>{row[1]}</td>
                <td className="faint">{row[2]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>`maxmemory` 要小于机器内存，给 RDB fork 的写时复制留空间，否则容易触发 OOM Killer。</li>
          <li>重启后 RDB 可能丢最后一段时间的数据；对数据敏感的场景用 AOF `everysec`，最多丢 1 秒。</li>
          <li>`protected-mode` 与 `bind 127.0.0.1` 是防公网裸奔的最后一道门，云上还要配安全组。</li>
          <li>慢查询阈值单位是微秒，`10000` 即 10ms，先用 `SLOWLOG GET 10` 看实际情况再调。</li>
          <li>Redis 7 起推荐用 ACL 用户 + 密码，`requirepass` 只是最简单的做法。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
