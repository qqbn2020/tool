import{a as e,i as t,o as n,t as r}from"./index-BGRFfFAc.js";import{n as i,t as a}from"./Panel-8iMPykS7.js";import{a as o,n as s,o as c,r as l,t as u}from"./Controls-C6i4X8GD.js";import{t as d}from"./clipboard-CKY9DLfy.js";var f=n(e(),1),p=t();function m(){let[e,t]=f.useState(`node`),[n,m]=f.useState(`3000`),[h,g]=f.useState(`dist`),[_,v]=f.useState(`20-alpine`),[y,b]=f.useState(`8.3-fpm`),[x,S]=f.useState(`on`),C=r(),w=f.useMemo(()=>{let t=x===`on`?`
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \\
  CMD wget -qO- http://127.0.0.1:${n}/ >/dev/null 2>&1 || exit 1

`:``;return e===`node`?`# 构建阶段
FROM node:${_} AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# 运行阶段
FROM node:${_}
ENV NODE_ENV=production PORT=${n}
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/${h} ./${h}
USER node
EXPOSE ${n}
${t}CMD ["node", "${h}/index.js"]
`:e===`php`?`FROM php:${y}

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
EXPOSE ${n===`3000`?`9000`:n}
${t}CMD ["php-fpm"]
`:e===`nginx`?`# 前端静态站
FROM node:${_} AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY --from=build /app/${h} /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
RUN sed -i 's/listen  *80;/listen ${n};/' /etc/nginx/conf.d/default.conf || true
EXPOSE ${n}
${t}CMD ["nginx", "-g", "daemon off;"]
`:e===`python`?`FROM python:3.12-slim AS build
WORKDIR /app
ENV PIP_NO_CACHE_DIR=1 PYTHONDONTWRITEBYTECODE=1
COPY requirements.txt .
RUN pip install --prefix=/install -r requirements.txt

FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1 PORT=${n}
WORKDIR /app
COPY --from=build /install /usr/local
COPY . .
RUN useradd -m -u 10001 app && chown -R app:app /app
USER app
EXPOSE ${n}
${t}CMD ["python", "-m", "uvicorn", "main:app", "--host", "0.0.0.0", "--port", "${n}"]
`:`FROM golang:1.23-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/app ./...

FROM gcr.io/distroless/static-debian12:nonroot
WORKDIR /app
COPY --from=build /out/app /app/app
USER nonroot:nonroot
EXPOSE ${n}
${t}ENTRYPOINT ["/app/app"]
`},[e,n,h,_,y,x]);return p.jsxs(i,{title:`Dockerfile 生成`,description:`多阶段构建 + 非 root 运行 + 健康检查，五个常见场景直接改版本号就能用`,children:[p.jsx(a,{title:`场景`,action:p.jsx(c,{value:e,onChange:e=>t(e),options:[{value:`node`,label:`Node`},{value:`php`,label:`PHP-FPM`},{value:`nginx`,label:`前端静态`},{value:`python`,label:`Python`},{value:`go`,label:`Go`}]}),children:p.jsxs(`div`,{className:`row`,style:{gap:12,flexWrap:`wrap`,alignItems:`flex-end`},children:[p.jsx(s,{label:`端口`,inline:!0,children:p.jsx(l,{value:n,onChange:m,type:`number`,ariaLabel:`端口`})}),p.jsx(s,{label:`产物目录`,inline:!0,hint:`Node / 前端用`,children:p.jsx(l,{value:h,onChange:g,ariaLabel:`产物目录`})}),(e===`node`||e===`nginx`)&&p.jsx(s,{label:`Node 基础镜像`,inline:!0,children:p.jsx(l,{value:_,onChange:v,ariaLabel:`Node 版本`})}),e===`php`&&p.jsx(s,{label:`PHP 基础镜像`,inline:!0,children:p.jsx(l,{value:y,onChange:b,ariaLabel:`PHP 版本`})}),p.jsx(c,{value:x,onChange:e=>S(e),options:[{value:`on`,label:`加健康检查`},{value:`off`,label:`不要`}]})]})}),p.jsx(a,{title:`Dockerfile`,action:p.jsx(u,{variant:`ghost`,onClick:()=>d(w).then(e=>C(e?`已复制`:`复制失败`,e?`success`:`error`)),children:`复制`}),children:p.jsx(o,{value:w,rows:22})}),p.jsxs(a,{title:`.dockerignore`,children:[p.jsx(o,{value:`.git
node_modules
dist
.env
.env.*
*.log
.DS_Store
coverage
.vscode
`,rows:9}),p.jsxs(`p`,{className:`faint`,style:{marginTop:10,lineHeight:1.8},children:[`别把 `,p.jsx(`code`,{className:`mono`,children:`.env`}),` 与 `,p.jsx(`code`,{className:`mono`,children:`node_modules`}),` 打进镜像： 前者泄漏密钥，后者让构建缓存全失效、镜像多出几百 MB。多阶段构建只把产物拷进最终镜像， 构建工具链不会留在线上。`]})]})]})}export{m as default};