import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const PRESETS = {
  prod: {
    memory: '256M',
    execution: '60',
    inputTime: '60',
    upload: '32M',
    post: '32M',
    display: 'Off',
  },
  dev: {
    memory: '512M',
    execution: '300',
    inputTime: '300',
    upload: '64M',
    post: '64M',
    display: 'On',
  },
} as const

export default function PhpIniTool() {
  const toast = useToast()
  const [env, setEnv] = useState('prod')
  const [memory, setMemory] = useState<string>(PRESETS.prod.memory)
  const [execution, setExecution] = useState<string>(PRESETS.prod.execution)
  const [upload, setUpload] = useState<string>(PRESETS.prod.upload)
  const [post, setPost] = useState<string>(PRESETS.prod.post)
  const [opcache, setOpcache] = useState('yes')
  const [timezone, setTimezone] = useState('Asia/Shanghai')
  const [errorLevel, setErrorLevel] = useState('E_ALL & ~E_DEPRECATED & ~E_STRICT')

  const applyPreset = (next: 'prod' | 'dev') => {
    setEnv(next)
    setMemory(PRESETS[next].memory)
    setExecution(PRESETS[next].execution)
    setUpload(PRESETS[next].upload)
    setPost(PRESETS[next].post)
  }

  const output = useMemo(() => {
    const display = env === 'prod' ? 'Off' : 'On'
    const lines = [
      `; ===== 环境：${env === 'prod' ? '生产' : '开发'} =====`,
      `memory_limit = ${memory}`,
      `max_execution_time = ${execution}`,
      `max_input_time = ${execution}`,
      '',
      'upload_max_filesize = ' + upload,
      'post_max_size = ' + post,
      'max_file_uploads = 20',
      'file_uploads = On',
      '',
      `display_errors = ${display}`,
      `display_startup_errors = ${display}`,
      'log_errors = On',
      `error_log = /var/log/php/error.log`,
      `error_reporting = ${errorLevel}`,
      '',
      `date.timezone = ${timezone}`,
      'default_charset = "UTF-8"',
      '',
      'expose_php = Off',
      'session.cookie_httponly = 1',
      'session.cookie_secure = 1',
      'session.use_strict_mode = 1',
      'session.gc_maxlifetime = 1440',
      '',
      '; 上传进度与安全',
      'session.upload_progress.enabled = On',
      'session.upload_progress.cleanup = On',
      'enable_post_data_reading = On',
      'allow_url_include = Off',
      'allow_url_fopen = On',
      '',
      `; OPcache（${opcache === 'yes' ? '生产建议常开' : '按需关闭'}）`,
      `opcache.enable = ${opcache === 'yes' ? '1' : '0'}`,
      'opcache.enable_cli = 0',
      'opcache.memory_consumption = 256',
      'opcache.interned_strings_buffer = 32',
      'opcache.max_accelerated_files = 20000',
      'opcache.validate_timestamps = ' + (env === 'prod' ? '0' : '1'),
      'opcache.revalidate_freq = 2',
      'opcache.save_comments = 1',
      'opcache.jit = off',
      'opcache.jit_buffer_size = 0',
    ]
    return lines.join('\n')
  }, [env, memory, execution, upload, post, opcache, timezone, errorLevel])

  return (
    <ToolLayout
      title="php.ini 调优片段"
      description="生产与开发两套参数，上传、内存、OPcache 一次配齐，直接贴进 php.ini 或 conf.d"
    >
      <Panel title="环境">
        <Field label="预设">
          <Select
            value={env}
            onChange={value => applyPreset(value as 'prod' | 'dev')}
            options={[
              { value: 'prod', label: '生产环境（严格、省内存）' },
              { value: 'dev', label: '开发环境（宽容、方便调试）' },
            ]}
          />
        </Field>
        <div className="grid2">
          <Field label="memory_limit">
            <Input value={memory} onChange={setMemory} placeholder="256M" />
          </Field>
          <Field label="max_execution_time（秒）">
            <Input value={execution} onChange={setExecution} type="number" min={10} max={3600} />
          </Field>
        </div>
        <div className="grid2">
          <Field label="upload_max_filesize">
            <Input value={upload} onChange={setUpload} placeholder="32M" />
          </Field>
          <Field label="post_max_size" hint="要略大于上传上限">
            <Input value={post} onChange={setPost} placeholder="32M" />
          </Field>
        </div>
        <div className="grid2">
          <Field label="OPcache">
            <Select
              value={opcache}
              onChange={setOpcache}
              options={[
                { value: 'yes', label: '开启（生产推荐）' },
                { value: 'no', label: '关闭（改代码立即生效）' },
              ]}
            />
          </Field>
          <Field label="时区">
            <Input value={timezone} onChange={setTimezone} placeholder="Asia/Shanghai" />
          </Field>
        </div>
        <Field label="error_reporting">
          <Input value={errorLevel} onChange={setErrorLevel} />
        </Field>
      </Panel>

      <Panel title="配置片段">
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

      <Panel title="生产 / 开发对照">
        <table className="data-table">
          <thead>
            <tr>
              <th>参数</th>
              <th>生产</th>
              <th>开发</th>
              <th>说明</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['display_errors', 'Off', 'On', '生产绝不能把报错显示给用户'],
              ['memory_limit', '128–256M', '512M', 'Composer 安装与图片处理吃内存'],
              ['max_execution_time', '30–60', '300', '长任务应交给队列而不是调大超时'],
              ['upload_max_filesize', '8–32M', '64M', '同时要改 Nginx client_max_body_size'],
              ['opcache.validate_timestamps', '0', '1', '生产关掉才不用每次检查文件时间'],
              ['error_reporting', 'E_ALL & ~E_DEPRECATED', 'E_ALL', '开发要看到全部提示'],
              ['expose_php', 'Off', 'On', '隐藏 X-Powered-By 响应头'],
            ].map(row => (
              <tr key={row[0]}>
                {row.map((cell, index) => (
                  <td key={index} className={index === 0 ? 'mono' : undefined}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>改完要重启 PHP-FPM 才生效：`systemctl reload php8.3-fpm`（FPM 读的是 `conf.d` 下的 ini）。</li>
          <li>`post_max_size` 小于上传文件大小时，`$_FILES` 会直接为空，这是最常见的「上传没反应」原因。</li>
          <li>生产开 OPcache 且 `validate_timestamps=0` 时，每次发布必须 reload FPM，否则跑的还是旧代码。</li>
          <li>`opcache.jit` 在 PHP 8 上收益因业务而异，先压测再决定，别盲目开。</li>
          <li>本片段只涵盖常用项，实际以 `php -i` 与官方手册为准。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
