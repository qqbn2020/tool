import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Kind = 'node' | 'php' | 'nginx' | 'python' | 'go'

export default function DockerfileGenTool() {
  const [kind, setKind] = useState<Kind>('node')
  const [port, setPort] = useState('3000')
  const [entry, setEntry] = useState('dist')
  const [nodeVersion, setNodeVersion] = useState('20-alpine')
  const [phpVersion, setPhpVersion] = useState('8.3-fpm')
  const [health, setHealth] = useState<'on' | 'off'>('on')
  const toast = useToast()

  const out = useMemo(() => {
    const healthBlock =
      health === 'on'
        ? `\nHEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \\\n  CMD wget -qO- http://127.0.0.1:${port}/ >/dev/null 2>&1 || exit 1\n\n`
        : ''

    if (kind === 'node') {
      return `# 构建阶段
FROM node:${nodeVersion} AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# 运行阶段
FROM node:${nodeVersion}
ENV NODE_ENV=production PORT=${port}
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/${entry} ./${entry}
USER node
EXPOSE ${port}
${healthBlock}CMD ["node", "${entry}/index.js"]
`
    }

    if (kind === 'php') {
      return `FROM php:${phpVersion}

RUN apt-get update \\
 && apt-get install -y --no-install-recommends git unzip libzip-dev libpng-dev \\
 && docker-php-ext-install pdo_mysql zip gd opcache \\
 && apt-get purge -y --auto-remove \\
 && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist
COPY . .
RUN composer dump-autoload --optimize --no-dev

RUN chown -R www-data:www-data storage bootstrap/cache 2>/dev/null || true
USER www-data
EXPOSE ${port === '3000' ? '9000' : port}
${healthBlock}CMD ["php-fpm"]
`
    }

    if (kind === 'nginx') {
      return `# 前端静态站
FROM node:${nodeVersion} AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY --from=build /app/${entry} /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
RUN sed -i 's/listen  *80;/listen ${port};/' /etc/nginx/conf.d/default.conf || true
EXPOSE ${port}
${healthBlock}CMD ["nginx", "-g", "daemon off;"]
`
    }

    if (kind === 'python') {
      return `FROM python:3.12-slim AS build
WORKDIR /app
ENV PIP_NO_CACHE_DIR=1 PYTHONDONTWRITEBYTECODE=1
COPY requirements.txt .
RUN pip install --prefix=/install -r requirements.txt

FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1 PORT=${port}
WORKDIR /app
COPY --from=build /install /usr/local
COPY . .
RUN useradd -m -u 10001 app && chown -R app:app /app
USER app
EXPOSE ${port}
${healthBlock}CMD ["python", "-m", "uvicorn", "main:app", "--host", "0.0.0.0", "--port", "${port}"]
`
    }

    return `FROM golang:1.23-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/app ./...

FROM gcr.io/distroless/static-debian12:nonroot
WORKDIR /app
COPY --from=build /out/app /app/app
USER nonroot:nonroot
EXPOSE ${port}
${healthBlock}ENTRYPOINT ["/app/app"]
`
  }, [kind, port, entry, nodeVersion, phpVersion, health])

  const ignore = `.git
node_modules
dist
.env
.env.*
*.log
.DS_Store
coverage
.vscode
`

  return (
    <ToolLayout title="Dockerfile 生成" description="多阶段构建 + 非 root 运行 + 健康检查，五个常见场景直接改版本号就能用">
      <Panel
        title="场景"
        action={
          <Segmented
            value={kind}
            onChange={(value) => setKind(value as Kind)}
            options={[
              { value: 'node', label: 'Node' },
              { value: 'php', label: 'PHP-FPM' },
              { value: 'nginx', label: '前端静态' },
              { value: 'python', label: 'Python' },
              { value: 'go', label: 'Go' },
            ]}
          />
        }
      >
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="端口" inline>
            <Input value={port} onChange={setPort} type="number" ariaLabel="端口" />
          </Field>
          <Field label="产物目录" inline hint="Node / 前端用">
            <Input value={entry} onChange={setEntry} ariaLabel="产物目录" />
          </Field>
          {(kind === 'node' || kind === 'nginx') && (
            <Field label="Node 基础镜像" inline>
              <Input value={nodeVersion} onChange={setNodeVersion} ariaLabel="Node 版本" />
            </Field>
          )}
          {kind === 'php' && (
            <Field label="PHP 基础镜像" inline>
              <Input value={phpVersion} onChange={setPhpVersion} ariaLabel="PHP 版本" />
            </Field>
          )}
          <Segmented
            value={health}
            onChange={(value) => setHealth(value as 'on' | 'off')}
            options={[
              { value: 'on', label: '加健康检查' },
              { value: 'off', label: '不要' },
            ]}
          />
        </div>
      </Panel>

      <Panel
        title="Dockerfile"
        action={<Button variant="ghost" onClick={() => copyText(out).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>复制</Button>}
      >
        <ResultBox value={out} rows={22} />
      </Panel>

      <Panel title=".dockerignore">
        <ResultBox value={ignore} rows={9} />
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          别把 <code className="mono">.env</code> 与 <code className="mono">node_modules</code> 打进镜像：
          前者泄漏密钥，后者让构建缓存全失效、镜像多出几百 MB。多阶段构建只把产物拷进最终镜像，
          构建工具链不会留在线上。
        </p>
      </Panel>
    </ToolLayout>
  )
}
