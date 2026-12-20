import{a as e,i as t,o as n,t as r}from"./index-CQwwT3MO.js";import{n as i,t as a}from"./Panel-BcwpMtVG.js";import{a as o,n as s,o as c,r as l,t as u}from"./Controls-C8UpyiYa.js";import{t as d}from"./clipboard-CKY9DLfy.js";var f=n(e(),1),p=t();function m(){let[e,t]=f.useState(`proxy`),[n,m]=f.useState(`api.example.com`),[h,g]=f.useState(`/var/www/app/dist`),[_,v]=f.useState(`http://127.0.0.1:8080`),[y,b]=f.useState(`/run/php/php8.3-fpm.sock`),[x,S]=f.useState(`/etc/letsencrypt/live/example.com`),[C,w]=f.useState(`on`),T=r(),E=f.useMemo(()=>{let t=C===`on`?`    gzip on;
    gzip_comp_level 5;
    gzip_min_length 1024;
    gzip_types text/plain text/css application/javascript application/json image/svg+xml;
`:``,r=`    location ~* \\.(?:css|js|png|jpe?g|gif|svg|webp|woff2?)$ {
        expires 30d;
        add_header Cache-Control "public, immutable";
        access_log off;
    }
`;return e===`proxy`?`# ${n} 反向代理
server {
    listen 80;
    server_name ${n};

    client_max_body_size 20m;
${t}
    location / {
        proxy_pass ${_};
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_read_timeout 60s;
        proxy_buffering off;
    }
}`:e===`spa`?`# ${n} 前端单页应用
server {
    listen 80;
    server_name ${n};

    root ${h};
    index index.html;
${t}
${r}
    location / {
        try_files $uri $uri/ /index.html;
    }

    location = /index.html {
        add_header Cache-Control "no-cache";
    }
}`:e===`php`?`# ${n} PHP 站点
server {
    listen 80;
    server_name ${n};

    root ${h};
    index index.php index.html;
    charset utf-8;
${t}
${r}
    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location ~ \\.php$ {
        include fastcgi_params;
        fastcgi_pass unix:${y};
        fastcgi_index index.php;
        fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
        fastcgi_read_timeout 60s;
    }

    location ~ /\\.(?!well-known) {
        deny all;
    }
}`:`# ${n} 强制 HTTPS
server {
    listen 80;
    server_name ${n} www.${n};
    return 301 https://${n}$request_uri;
}

server {
    listen 443 ssl;
    http2 on;
    server_name ${n};

    ssl_certificate     ${x}/fullchain.pem;
    ssl_certificate_key ${x}/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 1d;

    add_header Strict-Transport-Security "max-age=31536000" always;

    root ${h};
    index index.html;
${t}
    location / {
        try_files $uri $uri/ /index.html;
    }
}`},[e,n,h,_,y,x,C]),D=`# 语法检查与生效
nginx -t && systemctl reload nginx`;return p.jsxs(i,{title:`Nginx 配置生成`,description:`四类常见 server 块直接抄，改域名就能用；配好先 nginx -t 再 reload`,children:[p.jsxs(a,{title:`场景`,action:p.jsx(c,{value:e,onChange:e=>t(e),options:[{value:`proxy`,label:`反向代理`},{value:`spa`,label:`SPA 静态`},{value:`php`,label:`PHP 站点`},{value:`https`,label:`HTTPS`}]}),children:[p.jsxs(`div`,{className:`row`,style:{gap:12,flexWrap:`wrap`,alignItems:`flex-end`},children:[p.jsx(s,{label:`域名`,inline:!0,children:p.jsx(l,{value:n,onChange:m,ariaLabel:`域名`})}),e===`proxy`&&p.jsx(s,{label:`上游地址`,inline:!0,hint:`proxy_pass 目标`,children:p.jsx(l,{value:_,onChange:v,ariaLabel:`上游地址`})}),e!==`proxy`&&p.jsx(s,{label:`站点根目录`,inline:!0,children:p.jsx(l,{value:h,onChange:g,ariaLabel:`根目录`})}),e===`php`&&p.jsx(s,{label:`PHP-FPM 套接字`,inline:!0,children:p.jsx(l,{value:y,onChange:b,ariaLabel:`PHP 套接字`})}),e===`https`&&p.jsx(s,{label:`证书目录`,inline:!0,hint:`fullchain.pem 与 privkey.pem 所在目录`,children:p.jsx(l,{value:x,onChange:S,ariaLabel:`证书目录`})})]}),p.jsxs(`div`,{className:`row`,style:{marginTop:12,gap:12,alignItems:`center`},children:[p.jsx(c,{value:C,onChange:e=>w(e),options:[{value:`on`,label:`开 gzip`},{value:`off`,label:`不开`}]}),p.jsx(`span`,{className:`faint`,style:{fontSize:12.5},children:`静态资源会自带 30 天缓存头`})]})]}),p.jsx(a,{title:`配置`,action:p.jsx(u,{variant:`ghost`,onClick:()=>d(`${E}

${D}`).then(e=>T(e?`已复制配置`:`复制失败`,e?`success`:`error`)),children:`复制`}),children:p.jsx(o,{value:E,rows:22})}),p.jsxs(a,{title:`上线前检查`,children:[p.jsx(o,{rows:3,value:D}),p.jsxs(`p`,{className:`faint`,style:{marginTop:10,lineHeight:1.8},children:[`放在 `,p.jsx(`code`,{className:`mono`,children:`/etc/nginx/sites-available/`}),` 后软链到 `,p.jsx(`code`,{className:`mono`,children:`sites-enabled/`}),`； 反代场景记得在应用侧信任 X-Forwarded-* 头，否则 Laravel 生成的 URL 会变成 http。`]})]})]})}export{m as default};