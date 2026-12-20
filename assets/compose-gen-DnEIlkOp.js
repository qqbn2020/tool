import{a as e,i as t,o as n,t as r}from"./index-DnFl6FlA.js";import{n as i,t as a}from"./Panel-CfG6FNGm.js";import{a as o,n as s,r as c,t as l}from"./Controls-C-0f8MR4.js";import{t as u}from"./clipboard-CKY9DLfy.js";var d=n(e(),1),f=t(),p=[{key:`nginx`,text:`Nginx`},{key:`php`,text:`PHP-FPM`},{key:`mysql`,text:`MySQL`},{key:`redis`,text:`Redis`},{key:`node`,text:`Node / 前端构建`}];function m(){let[e,t]=d.useState(`myapp`),[n,m]=d.useState(`8.3`),[h,g]=d.useState(`22`),[_,v]=d.useState(`app`),[y,b]=d.useState({nginx:!0,php:!0,mysql:!0,redis:!0,node:!1}),x=r(),S=d.useMemo(()=>{let t=[];y.nginx&&t.push(`  nginx:
    image: nginx:1.27-alpine
    ports:
      - "8080:80"
    volumes:
      - ./public:/var/www/html:ro
      - ./docker/nginx/default.conf:/etc/nginx/conf.d/default.conf:ro
    depends_on:${y.php?`
      php:
        condition: service_started`:` []`}
    restart: unless-stopped`),y.php&&t.push(`  php:
    image: php:${n}-fpm-alpine
    working_dir: /var/www/html
    volumes:
      - ./:/var/www/html
    environment:
      TZ: Asia/Shanghai
${y.mysql?`      DB_HOST: mysql
      DB_DATABASE: ${_}
      DB_USERNAME: ${e}
      DB_PASSWORD: \${DB_PASSWORD:?set DB_PASSWORD in .env}
`:``}    depends_on:${y.mysql||y.redis?`
${[y.mysql?`      mysql:
        condition: service_healthy`:``,y.redis?`      redis:
        condition: service_started`:``].filter(Boolean).join(`
`)}`:` []`}
    restart: unless-stopped`),y.mysql&&t.push(`  mysql:
    image: mysql:8.4
    command: --character-set-server=utf8mb4 --collation-server=utf8mb4_0900_ai_ci
    environment:
      MYSQL_ROOT_PASSWORD: \${DB_ROOT_PASSWORD:?set DB_ROOT_PASSWORD in .env}
      MYSQL_DATABASE: ${_}
      MYSQL_USER: ${e}
      MYSQL_PASSWORD: \${DB_PASSWORD:?set DB_PASSWORD in .env}
      TZ: Asia/Shanghai
    volumes:
      - db-data:/var/lib/mysql
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "127.0.0.1", "-p\${DB_ROOT_PASSWORD}"]
      interval: 10s
      timeout: 5s
      retries: 10
    restart: unless-stopped`),y.redis&&t.push(`  redis:
    image: redis:7-alpine
    command: ["redis-server", "--appendonly", "yes", "--maxmemory-policy", "allkeys-lru"]
    volumes:
      - redis-data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 3s
      retries: 5
    restart: unless-stopped`),y.node&&t.push(`  node:
    image: node:${h}-alpine
    working_dir: /app
    volumes:
      - ./:/app
    command: sh -c "npm ci && npm run build"
    environment:
      NODE_ENV: development
    profiles: ["build"]
    restart: "no"`);let r=[y.mysql?`  db-data:`:``,y.redis?`  redis-data:`:``].filter(Boolean);return`services:
${t.join(`

`)}
${r.length?`
volumes:
${r.join(`
`)}
`:``}`},[_,h,y,n,e]);return`${Math.random().toString(36).slice(2,8)}`,f.jsxs(i,{title:`docker-compose 生成`,description:`服务间顺序靠 depends_on 的 condition 保证：MySQL 没 ready 就启动 PHP 会一直连不上，所以给了 healthcheck`,children:[f.jsxs(a,{title:`服务`,children:[f.jsx(`div`,{className:`row`,style:{gap:8,flexWrap:`wrap`,marginBottom:12},children:p.map(e=>f.jsxs(l,{variant:y[e.key]?`primary`:`ghost`,onClick:()=>b(t=>({...t,[e.key]:!t[e.key]})),children:[y[e.key]?`✓ `:``,e.text]},e.key))}),f.jsxs(`div`,{className:`row`,style:{gap:12,flexWrap:`wrap`,alignItems:`flex-end`},children:[f.jsx(s,{label:`项目名`,inline:!0,hint:`同时作数据库用户`,children:f.jsx(c,{value:e,onChange:t,ariaLabel:`项目名`,style:{width:140}})}),f.jsx(s,{label:`数据库名`,inline:!0,children:f.jsx(c,{value:_,onChange:v,ariaLabel:`数据库名`,style:{width:140}})}),f.jsx(s,{label:`PHP 版本`,inline:!0,children:f.jsx(c,{value:n,onChange:m,ariaLabel:`PHP 版本`,style:{width:100}})}),f.jsx(s,{label:`Node 版本`,inline:!0,children:f.jsx(c,{value:h,onChange:g,ariaLabel:`Node 版本`,style:{width:100}})})]})]}),f.jsx(a,{title:`compose.yaml`,action:f.jsx(l,{variant:`ghost`,onClick:async()=>{let e=await u(S);x(e?`已复制 compose.yaml`:`复制失败`,e?`success`:`error`)},children:`复制`}),children:f.jsx(o,{value:S,rows:26})}),f.jsxs(a,{title:`配套文件与命令`,children:[f.jsx(o,{value:`# .env（必须建，compose 里的 :? 语法会强制它存在）
DB_PASSWORD=your-strong-password
DB_ROOT_PASSWORD=your-root-password

# 启动（前台看日志）
docker compose up -d && docker compose logs -f --tail=50

# 进 PHP 容器装扩展（Alpine 镜像自带扩展很少）
docker compose exec php apk add --no-cache icu-dev libzip-dev \\
  && docker compose exec php docker-php-ext-install pdo_mysql intl zip

# 备份数据库
docker compose exec mysql sh -c 'exec mysqldump -u root -p"$MYSQL_ROOT_PASSWORD" ${_}' > backup.sql`,rows:16}),f.jsxs(`p`,{className:`faint`,style:{margin:`10px 0 0`,fontSize:13},children:[`生产环境别用 `,f.jsx(`span`,{className:`mono`,children:`docker compose up`}),` 直接暴露 3306；把 `,f.jsx(`span`,{className:`mono`,children:`ports`}),` 换成内网监听或干脆删掉，只让容器间通过服务名访问。`]})]})]})}export{m as default};