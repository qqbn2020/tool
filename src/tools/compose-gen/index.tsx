import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { useToast } from '../../shared/components/Toast'
import { Button, Field, ResultBox, Input } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'

type Service = 'nginx' | 'php' | 'mysql' | 'redis' | 'node'

const LABELS: { key: Service; text: string }[] = [
  { key: 'nginx', text: 'Nginx' },
  { key: 'php', text: 'PHP-FPM' },
  { key: 'mysql', text: 'MySQL' },
  { key: 'redis', text: 'Redis' },
  { key: 'node', text: 'Node / 前端构建' },
]

export default function ComposeGenTool() {
  const [project, setProject] = useState('myapp')
  const [phpVersion, setPhpVersion] = useState('8.3')
  const [nodeVersion, setNodeVersion] = useState('22')
  const [dbName, setDbName] = useState('app')
  const [on, setOn] = useState<Record<Service, boolean>>({ nginx: true, php: true, mysql: true, redis: true, node: false })
  const toast = useToast()

  const yaml = useMemo(() => {
    const blocks: string[] = []
    if (on.nginx) {
      blocks.push(`  nginx:
    image: nginx:1.27-alpine
    ports:
      - "8080:80"
    volumes:
      - ./public:/var/www/html:ro
      - ./docker/nginx/default.conf:/etc/nginx/conf.d/default.conf:ro
    depends_on:${on.php ? '\n      php:\n        condition: service_started' : ' []'}
    restart: unless-stopped`)
    }
    if (on.php) {
      blocks.push(`  php:
    image: php:${phpVersion}-fpm-alpine
    working_dir: /var/www/html
    volumes:
      - ./:/var/www/html
    environment:
      TZ: Asia/Shanghai
${on.mysql ? `      DB_HOST: mysql\n      DB_DATABASE: ${dbName}\n      DB_USERNAME: ${project}\n      DB_PASSWORD: \${DB_PASSWORD:?set DB_PASSWORD in .env}\n` : ''}    depends_on:${on.mysql || on.redis ? `\n${[on.mysql ? '      mysql:\n        condition: service_healthy' : '', on.redis ? '      redis:\n        condition: service_started' : ''].filter(Boolean).join('\n')}` : ' []'}
    restart: unless-stopped`)
    }
    if (on.mysql) {
      blocks.push(`  mysql:
    image: mysql:8.4
    command: --character-set-server=utf8mb4 --collation-server=utf8mb4_0900_ai_ci
    environment:
      MYSQL_ROOT_PASSWORD: \${DB_ROOT_PASSWORD:?set DB_ROOT_PASSWORD in .env}
      MYSQL_DATABASE: ${dbName}
      MYSQL_USER: ${project}
      MYSQL_PASSWORD: \${DB_PASSWORD:?set DB_PASSWORD in .env}
      TZ: Asia/Shanghai
    volumes:
      - db-data:/var/lib/mysql
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "127.0.0.1", "-p\${DB_ROOT_PASSWORD}"]
      interval: 10s
      timeout: 5s
      retries: 10
    restart: unless-stopped`)
    }
    if (on.redis) {
      blocks.push(`  redis:
    image: redis:7-alpine
    command: ["redis-server", "--appendonly", "yes", "--maxmemory-policy", "allkeys-lru"]
    volumes:
      - redis-data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 3s
      retries: 5
    restart: unless-stopped`)
    }
    if (on.node) {
      blocks.push(`  node:
    image: node:${nodeVersion}-alpine
    working_dir: /app
    volumes:
      - ./:/app
    command: sh -c "npm ci && npm run build"
    environment:
      NODE_ENV: development
    profiles: ["build"]
    restart: "no"`)
    }
    const volumes = [on.mysql ? '  db-data:' : '', on.redis ? '  redis-data:' : ''].filter(Boolean)
    return `services:
${blocks.join('\n\n')}
${volumes.length ? `\nvolumes:\n${volumes.join('\n')}\n` : ''}`
  }, [dbName, nodeVersion, on, phpVersion, project])

  const envFile = `# .env（不要提交进 git）
DB_PASSWORD=change-me-${Math.random().toString(36).slice(2, 8)}
DB_ROOT_PASSWORD=change-me-root`
  void envFile

  return (
    <ToolLayout title="docker-compose 生成" description="服务间顺序靠 depends_on 的 condition 保证：MySQL 没 ready 就启动 PHP 会一直连不上，所以给了 healthcheck">
      <Panel title="服务">
        <div className="row" style={{ gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
          {LABELS.map((item) => (
            <Button key={item.key} variant={on[item.key] ? 'primary' : 'ghost'} onClick={() => setOn((prev) => ({ ...prev, [item.key]: !prev[item.key] }))}>
              {on[item.key] ? '✓ ' : ''}{item.text}
            </Button>
          ))}
        </div>
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="项目名" inline hint="同时作数据库用户">
            <Input value={project} onChange={setProject} ariaLabel="项目名" style={{ width: 140 }} />
          </Field>
          <Field label="数据库名" inline>
            <Input value={dbName} onChange={setDbName} ariaLabel="数据库名" style={{ width: 140 }} />
          </Field>
          <Field label="PHP 版本" inline>
            <Input value={phpVersion} onChange={setPhpVersion} ariaLabel="PHP 版本" style={{ width: 100 }} />
          </Field>
          <Field label="Node 版本" inline>
            <Input value={nodeVersion} onChange={setNodeVersion} ariaLabel="Node 版本" style={{ width: 100 }} />
          </Field>
        </div>
      </Panel>

      <Panel
        title="compose.yaml"
        action={
          <Button
            variant="ghost"
            onClick={async () => {
              const ok = await copyText(yaml)
              toast(ok ? '已复制 compose.yaml' : '复制失败', ok ? 'success' : 'error')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={yaml} rows={26} />
      </Panel>

      <Panel title="配套文件与命令">
        <ResultBox
          value={`# .env（必须建，compose 里的 :? 语法会强制它存在）
DB_PASSWORD=your-strong-password
DB_ROOT_PASSWORD=your-root-password

# 启动（前台看日志）
docker compose up -d && docker compose logs -f --tail=50

# 进 PHP 容器装扩展（Alpine 镜像自带扩展很少）
docker compose exec php apk add --no-cache icu-dev libzip-dev \\
  && docker compose exec php docker-php-ext-install pdo_mysql intl zip

# 备份数据库
docker compose exec mysql sh -c 'exec mysqldump -u root -p"$MYSQL_ROOT_PASSWORD" ${dbName}' > backup.sql`}
          rows={16}
        />
        <p className="faint" style={{ margin: '10px 0 0', fontSize: 13 }}>
          生产环境别用 <span className="mono">docker compose up</span> 直接暴露 3306；把 <span className="mono">ports</span> 换成内网监听或干脆删掉，只让容器间通过服务名访问。
        </p>
      </Panel>
    </ToolLayout>
  )
}
