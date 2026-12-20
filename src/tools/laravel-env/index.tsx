import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

export default function LaravelEnvTool() {
  const toast = useToast()
  const [name, setName] = useState('ToolHub')
  const [env, setEnv] = useState('local')
  const [debug, setDebug] = useState('true')
  const [url, setUrl] = useState('http://localhost:8000')
  const [dbHost, setDbHost] = useState('127.0.0.1')
  const [dbName, setDbName] = useState('toolhub')
  const [dbUser, setDbUser] = useState('root')
  const [cache, setCache] = useState('file')
  const [session, setSession] = useState('file')
  const [queue, setQueue] = useState('database')
  const [redisHost, setRedisHost] = useState('127.0.0.1')
  const [mailer, setMailer] = useState('log')

  const output = useMemo(() => {
    const lines = [
      'APP_NAME="' + name + '"',
      `APP_ENV=${env}`,
      'APP_KEY=',
      `APP_DEBUG=${debug}`,
      `APP_URL=${url}`,
      'APP_TIMEZONE=Asia/Shanghai',
      'APP_LOCALE=zh_CN',
      'APP_FALLBACK_LOCALE=en',
      '',
      'LOG_CHANNEL=stack',
      `LOG_LEVEL=${env === 'production' ? 'warning' : 'debug'}`,
      '',
      `DB_CONNECTION=mysql`,
      `DB_HOST=${dbHost}`,
      'DB_PORT=3306',
      `DB_DATABASE=${dbName}`,
      `DB_USERNAME=${dbUser}`,
      'DB_PASSWORD=',
      'DB_CHARSET=utf8mb4',
      'DB_COLLATION=utf8mb4_unicode_ci',
      '',
      `CACHE_STORE=${cache}`,
      `SESSION_DRIVER=${session}`,
      'SESSION_LIFETIME=120',
      `QUEUE_CONNECTION=${queue}`,
      '',
      `REDIS_HOST=${redisHost}`,
      'REDIS_PORT=6379',
      'REDIS_PASSWORD=null',
      '',
      `MAIL_MAILER=${mailer}`,
      'MAIL_HOST=127.0.0.1',
      'MAIL_PORT=1025',
      'MAIL_FROM_ADDRESS="hello@example.com"',
      'MAIL_FROM_NAME="${APP_NAME}"',
      '',
      'FILESYSTEM_DISK=local',
    ]
    if (env === 'production') {
      lines.push('', 'BROADCAST_CONNECTION=log', 'SESSION_SECURE_COOKIE=true', 'SESSION_ENCRYPT=true')
    }
    return lines.join('\n')
  }, [name, env, debug, url, dbHost, dbName, dbUser, cache, session, queue, redisHost, mailer])

  const commands = useMemo(() => {
    const list = ['php artisan key:generate', 'php artisan migrate --force']
    if (env === 'production') {
      list.push('php artisan config:cache', 'php artisan route:cache', 'php artisan view:cache', 'php artisan optimize')
    } else {
      list.push('php artisan config:clear', 'php artisan storage:link')
    }
    return list.join('\n')
  }, [env])

  const tips = useMemo(() => {
    const list: string[] = []
    if (env === 'production' && debug === 'true') list.push('生产环境开了 APP_DEBUG=true 会暴露堆栈与数据库信息，务必改成 false。')
    if (env === 'production' && cache === 'file') list.push('生产建议 CACHE_STORE=redis，file 缓存在多机部署时无法共享。')
    if (env === 'production' && session === 'file') list.push('多台服务器时 SESSION_DRIVER 用 redis 或 database，否则登录态会串。')
    if (queue === 'sync') list.push('QUEUE_CONNECTION=sync 会让任务同步执行，耗时任务要改成 redis 或 database 并跑 queue:work。')
    if (mailer === 'log') list.push('邮件驱动是 log，只写日志不真发，上线前要换成 smtp。')
    list.push('.env 必须写进 .gitignore，生产用配置管理或 CI 变量注入，别把数据库密码提交到仓库。')
    return list
  }, [env, debug, cache, session, queue, mailer])

  return (
    <ToolLayout
      title="Laravel .env 生成"
      description="按环境生成 Laravel 的 .env，并把部署时必须的命令与常见配置陷阱一起列出来"
    >
      <Panel title="应用">
        <div className="grid2">
          <Field label="APP_NAME">
            <Input value={name} onChange={setName} placeholder="ToolHub" />
          </Field>
          <Field label="APP_ENV">
            <Select
              value={env}
              onChange={value => {
                setEnv(value)
                setDebug(value === 'production' ? 'false' : 'true')
              }}
              options={[
                { value: 'local', label: 'local' },
                { value: 'testing', label: 'testing' },
                { value: 'production', label: 'production' },
              ]}
            />
          </Field>
        </div>
        <div className="grid2">
          <Field label="APP_DEBUG">
            <Select
              value={debug}
              onChange={setDebug}
              options={[
                { value: 'true', label: 'true' },
                { value: 'false', label: 'false' },
              ]}
            />
          </Field>
          <Field label="APP_URL">
            <Input value={url} onChange={setUrl} placeholder="https://example.com" />
          </Field>
        </div>
      </Panel>

      <Panel title="数据库">
        <div className="grid2">
          <Field label="DB_HOST">
            <Input value={dbHost} onChange={setDbHost} />
          </Field>
          <Field label="DB_DATABASE">
            <Input value={dbName} onChange={setDbName} />
          </Field>
        </div>
        <Field label="DB_USERNAME" hint="密码留空，手填更安全">
          <Input value={dbUser} onChange={setDbUser} />
        </Field>
      </Panel>

      <Panel title="缓存 / 会话 / 队列">
        <div className="grid2">
          <Field label="CACHE_STORE" hint="多机部署用 redis">
            <Select
              value={cache}
              onChange={setCache}
              options={['file', 'redis', 'database', 'array'].map(value => ({ value, label: value }))}
            />
          </Field>
          <Field label="SESSION_DRIVER" hint="多机部署用 redis 或 database">
            <Select
              value={session}
              onChange={setSession}
              options={['file', 'redis', 'database', 'cookie'].map(value => ({ value, label: value }))}
            />
          </Field>
        </div>
        <div className="grid2">
          <Field label="QUEUE_CONNECTION" hint="sync 会同步执行，耗时任务改用 database">
            <Select
              value={queue}
              onChange={setQueue}
              options={['sync', 'database', 'redis'].map(value => ({ value, label: value }))}
            />
          </Field>
          <Field label="REDIS_HOST">
            <Input value={redisHost} onChange={setRedisHost} />
          </Field>
        </div>
        <Field label="MAIL_MAILER" hint="本地开发用 log，上线换 smtp">
          <Select
            value={mailer}
            onChange={setMailer}
            options={['log', 'smtp', 'ses', 'mailgun'].map(value => ({ value, label: value }))}
          />
        </Field>
      </Panel>

      <Panel title=".env">
        <ResultBox value={output} rows={30} />
        <div className="row" style={{ marginTop: 8 }}>
          <Button
            onClick={async () => {
              const ok = await copyText(output)
              toast(ok ? '已复制 .env' : '复制失败', ok ? 'success' : 'error')
            }}
          >
            复制
          </Button>
        </div>
      </Panel>

      <Panel title="部署命令">
        <ResultBox value={commands} rows={7} />
      </Panel>

      <Panel title="检查">
        <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          {tips.map(tip => (
            <li key={tip} className="faint">
              {tip}
            </li>
          ))}
        </ul>
      </Panel>
    </ToolLayout>
  )
}
