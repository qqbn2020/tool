import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, ResultBox, Select, TextBox } from '../../shared/components/Controls'

type Preset = 'combined' | 'perf' | 'json'

interface FieldRow {
  field: string
  variable: string
  value: string
}

const SAMPLE_COMBINED =
  '112.65.12.34 - - [20/Dec/2026:14:29:01 +0800] "GET /tool/css-cursor HTTP/1.1" 200 8342 "https://qqbn2020.github.io/tool/" "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36"'

const SAMPLE_PERF =
  '112.65.12.34 - - [20/Dec/2026:14:29:01 +0800] "GET /tool/css-cursor HTTP/1.1" 200 8342 "https://qqbn2020.github.io/tool/" "Mozilla/5.0 Chrome/131.0" 0.037 0.021 203.0.113.9'

const SAMPLE_JSON =
  '{"time":"2026-12-20T14:29:01+08:00","remote_addr":"112.65.12.34","method":"GET","uri":"/tool/css-cursor","status":200,"bytes":8342,"request_time":0.037,"upstream_time":"0.021","referer":"https://qqbn2020.github.io/tool/","ua":"Mozilla/5.0 Chrome/131.0"}'

const CONFIGS: Record<Preset, { label: string; format: string; sample: string }> = {
  combined: {
    label: 'combined（Nginx 默认）',
    format: `log_format  main  '$remote_addr - $remote_user [$time_local] "$request" '
                      '$status $body_bytes_sent "$http_referer" '
                      '"$http_user_agent"';

access_log  /var/log/nginx/access.log  main;`,
    sample: SAMPLE_COMBINED,
  },
  perf: {
    label: 'perf（加耗时与真实 IP）',
    format: `log_format  perf  '$remote_addr - $remote_user [$time_local] "$request" '
                      '$status $body_bytes_sent "$http_referer" "$http_user_agent" '
                      '$request_time $upstream_response_time $http_x_forwarded_for';

access_log  /var/log/nginx/access.log  perf;
# 注意：$http_x_forwarded_for 只在经过代理时才有值，直连为空串，字段数会少一项`,

    sample: SAMPLE_PERF,
  },
  json: {
    label: 'json（推荐给 ELK / Loki）',
    format: `log_format  json  escape=json '{'
                      '"time":"$time_iso8601",'
                      '"remote_addr":"$remote_addr",'
                      '"method":"$request_method",'
                      '"uri":"$request_uri",'
                      '"status":$status,'
                      '"bytes":$body_bytes_sent,'
                      '"request_time":$request_time,'
                      '"upstream_time":"$upstream_response_time",'
                      '"referer":"$http_referer",'
                      '"ua":"$http_user_agent"'
                      '}';

access_log  /var/log/nginx/access.log  json;`,
    sample: SAMPLE_JSON,
  },
}

function parseCombined(line: string): FieldRow[] | null {
  const match =
    /^(\S+) (\S+) (\S+) \[([^\]]+)\] "([^"]*)" (\d{3}) (\S+) "([^"]*)" "([^"]*)"/.exec(line.trim())
  if (!match) return null
  const request = match[5].split(' ')
  return [
    { field: '客户端地址', variable: '$remote_addr', value: match[1] },
    { field: '远程用户（- 表示未认证）', variable: '$remote_user', value: match[2] },
    { field: '时间', variable: '$time_local', value: match[4] },
    { field: '请求方法', variable: '$request_method', value: request[0] ?? '' },
    { field: '请求路径', variable: '$request_uri', value: request[1] ?? '' },
    { field: '协议', variable: '$server_protocol', value: request[2] ?? '' },
    { field: '完整请求行', variable: '$request', value: match[5] },
    { field: '状态码', variable: '$status', value: match[6] },
    { field: '响应字节数', variable: '$body_bytes_sent', value: match[7] },
    { field: '来源页', variable: '$http_referer', value: match[8] || '-' },
    { field: 'User-Agent', variable: '$http_user_agent', value: match[9] },
  ]
}

function parsePerf(line: string): FieldRow[] | null {
  const match =
    /^(\S+) (\S+) (\S+) \[([^\]]+)\] "([^"]*)" (\d{3}) (\S+) "([^"]*)" "([^"]*)" (\S+) (\S+) (\S*)/.exec(
      line.trim(),
    )
  if (!match) return null
  const base = parseCombined(line)
  if (!base) return null
  return [
    ...base,
    { field: '总请求耗时（秒）', variable: '$request_time', value: match[10] },
    { field: '上游响应耗时（秒）', variable: '$upstream_response_time', value: match[11] },
    { field: '代理链真实 IP', variable: '$http_x_forwarded_for', value: match[12] || '（空）' },
  ]
}

function parseJson(line: string): FieldRow[] | null {
  try {
    const data = JSON.parse(line.trim()) as Record<string, unknown>
    const map: [string, string][] = [
      ['time', '$time_iso8601'],
      ['remote_addr', '$remote_addr'],
      ['method', '$request_method'],
      ['uri', '$request_uri'],
      ['status', '$status'],
      ['bytes', '$body_bytes_sent'],
      ['request_time', '$request_time'],
      ['upstream_time', '$upstream_response_time'],
      ['referer', '$http_referer'],
      ['ua', '$http_user_agent'],
    ]
    return map
      .filter(([key]) => key in data)
      .map(([key, variable]) => ({ field: key, variable, value: String(data[key]) }))
  } catch {
    return null
  }
}

export default function NginxLogTool() {
  const [preset, setPreset] = useState<Preset>('combined')
  const [line, setLine] = useState(SAMPLE_COMBINED)

  const config = CONFIGS[preset]

  const parsed = useMemo(() => {
    const text = line.trim()
    if (!text) return { rows: [] as FieldRow[], error: '' }
    const rows =
      preset === 'json' ? parseJson(text) : preset === 'perf' ? parsePerf(text) : parseCombined(text)
    if (!rows) return { rows: [], error: '这行日志和所选格式对不上，检查分隔符、引号或字段数量' }
    return { rows, error: '' }
  }, [line, preset])

  const changePreset = (value: Preset) => {
    setPreset(value)
    setLine(CONFIGS[value].sample)
  }

  return (
    <ToolLayout
      title="Nginx 日志格式生成"
      description="选定日志格式拿到可直接粘贴的 log_format，再把真实日志行拆成字段表，排查线上问题时不用肉眼数引号"
    >
      <Panel title="格式">
        <Field label="预设">
          <Select
            value={preset}
            onChange={(value) => changePreset(value as Preset)}
            grow
            options={[
              { value: 'combined', label: CONFIGS.combined.label },
              { value: 'perf', label: CONFIGS.perf.label },
              { value: 'json', label: CONFIGS.json.label },
            ]}
          />
        </Field>
      </Panel>

      <Panel title="log_format 配置">
        <ResultBox value={config.format} rows={12} />
      </Panel>

      <Panel title="解析一行日志" action={<span className="chip">{parsed.rows.length} 个字段</span>}>
        <TextBox value={line} onChange={setLine} rows={4} />
        {parsed.error && (
          <div style={{ color: 'var(--danger)', fontSize: 13, marginTop: 8 }}>{parsed.error}</div>
        )}
        {parsed.rows.length > 0 && (
          <table className="data-table" style={{ marginTop: 10 }}>
            <thead>
              <tr>
                <th>含义</th>
                <th>Nginx 变量</th>
                <th>值</th>
              </tr>
            </thead>
            <tbody>
              {parsed.rows.map((row) => (
                <tr key={row.variable}>
                  <td>{row.field}</td>
                  <td className="mono faint">{row.variable}</td>
                  <td className="mono" style={{ wordBreak: 'break-all' }}>{row.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      <Panel title="字段速查">
        <table className="data-table">
          <thead>
            <tr>
              <th>变量</th>
              <th>含义 / 注意点</th>
            </tr>
          </thead>
          <tbody>
            <tr><td className="mono">$remote_addr</td><td>直连对端地址；挂了 CDN 就是 CDN 的 IP，真实 IP 要看 X-Forwarded-For</td></tr>
            <tr><td className="mono">$request_time</td><td>从收到首字节到响应完成的总耗时，含客户端慢速上传的影响</td></tr>
            <tr><td className="mono">$upstream_response_time</td><td>后端响应耗时；多个上游用逗号分隔，与 $upstream_addr 顺序对应</td></tr>
            <tr><td className="mono">$body_bytes_sent</td><td>响应体字节数，不含响应头；开着 gzip 时是压缩后的大小</td></tr>
            <tr><td className="mono">$status</td><td>000 表示客户端在响应前断开，属正常噪声，统计错误率时要排除</td></tr>
            <tr><td className="mono">$http_referer</td><td>来源页，可能为空；不要与会话级 referer 校验混用</td></tr>
            <tr><td className="mono">$request_uri</td><td>含查询串的原始请求行 URI，做聚合统计比 $uri 有用</td></tr>
          </tbody>
        </table>
      </Panel>

      <Panel title="分析命令">
        <ResultBox
          rows={8}
          value={`# 状态码分布
awk '{print $9}' access.log | sort | uniq -c | sort -rn | head -20

# 最慢的 20 个请求（perf 格式，$request_time 是倒数第 3 列）
awk '{print $(NF-2), $7}' access.log | sort -rn | head -20

# 按接口统计平均耗时
awk '{sum[$7]+=$(NF-2); cnt[$7]++} END {for (u in sum) printf "%.3f %s\\n", sum[u]/cnt[u], u}' access.log | sort -rn | head -20

# 4xx/5xx 单独看
awk '$9 ~ /^[45]/ {print $9, $7, $1}' access.log | sort | uniq -c | sort -rn | head -30`}
        />
      </Panel>
    </ToolLayout>
  )
}
