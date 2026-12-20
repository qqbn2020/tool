import{a as e,i as t,o as n,t as r}from"./index-BY1Lsnx7.js";import{n as i,t as a}from"./Panel-Blk4NNCs.js";import{a as o,n as s,r as c,t as l}from"./Controls-DIc7ruY4.js";import{t as u}from"./clipboard-CKY9DLfy.js";var d=n(e(),1),f=t(),p=[`Sun`,`Mon`,`Tue`,`Wed`,`Thu`,`Fri`,`Sat`],m=(e,t,n,r)=>{let i=new Set;for(let a of e.split(`,`)){let e=a.trim();if(!e)continue;if(e===`*`){for(let e=t;e<=n;e+=1)i.add(e);continue}let o=e.match(/^(\*|\d+(?:-\d+)?)\/(\d+)$/);if(o){let e=Number(o[2]);if(!e||e<=0)return{set:null,error:`${r} 的步长不合法`};let a=t,s=n;if(o[1]!==`*`){let e=o[1].split(`-`).map(Number);a=e[0],s=e[1]??n}for(let t=a;t<=s;t+=e)i.add(t);continue}let s=e.match(/^(\d+)-(\d+)$/);if(s){let e=Number(s[1]),a=Number(s[2]);if(e<t||a>n||e>a)return{set:null,error:`${r} 范围越界`};for(let t=e;t<=a;t+=1)i.add(t)}else if(/^\d+$/.test(e)){let a=Number(e);if(a<t||a>n)return{set:null,error:`${r} 超出 ${t}–${n}`};i.add(a)}else return{set:null,error:`${r} 含无法识别的片段「${e}」`}}return{set:i,error:``}},h=e=>String(e).padStart(2,`0`);function g(){let[e,t]=d.useState(`30 3 * * 1-5`),[n,g]=d.useState(`backup`),[_,v]=d.useState(`/usr/local/bin/backup.sh`),[y,b]=d.useState(`/var/www`),[x,S]=d.useState(`www-data`),C=r(),w=d.useMemo(()=>{let t=e.trim().split(/\s+/);if(t.length!==5)return{error:`需要 5 个字段：分 时 日 月 周`,calendar:``,human:``,next:``};let[n,r,i,a,o]=t,s=m(n,0,59,`分钟`),c=m(r,0,23,`小时`),l=m(i,1,31,`日`),u=m(a,1,12,`月`),d=m(o.replace(/7/g,`0`),0,6,`星期`),f=s.error||c.error||l.error||u.error||d.error;if(f)return{error:f,calendar:``,human:``,next:``};let g=[...s.set??[]].sort((e,t)=>e-t),_=[...c.set??[]].sort((e,t)=>e-t),v=(l.set?.size??0)===31,y=(u.set?.size??0)===12,b=(d.set?.size??0)===7,x=(e,t,n)=>{let r=[...e].sort((e,t)=>e-t),i=r.length>1?r[1]-r[0]:0;if(!i)return 0;for(let e=0;e<r.length;e+=1)if(r[e]!==r[0]+e*i)return 0;return r[0]===t&&r[r.length-1]+i>n?+i:0},S=(s.set?.size??0)===60?1:x(s.set??new Set,0,59),C=(c.set?.size??0)===24?1:x(c.set??new Set,0,23),w=(e,t)=>`${h(e)}:${h(t)}`,T=[...d.set??[]].map(e=>p[e]),E=[...d.set??[]].sort((e,t)=>e-t),D=E.length>2&&E.every((e,t)=>e===E[0]+t)?`${p[E[0]]}..${p[E[E.length-1]]}`:T.join(`,`),O=``;if(!v&&!b)O=`不可直接对应：systemd 不支持「日 或 星期」同时限定的 OR 语义，建议拆成两个 timer，或只保留一个条件`;else if(g.length===1&&g[0]===0&&C>1&&v&&y&&b)O=`*-*-* *:0/${C}:00`;else if(S>1&&_.length===24&&v&&y&&b)O=`*-*-* *:00/${S}:00`;else if(g.length===1&&_.length===1){let e=`${w(_[0],g[0])}`;O=v&&y&&b?`*-*-* ${e}:00`:!b&&v?`${D} ${e}:00`:b&&!v?`*-*-${[...l.set??[]].map(h).join(`,`)} ${e}:00`:`${D} *-*-${[...l.set??[]].map(h).join(`,`)} ${e}:00`}else if(g.length===1&&_.length>1&&v&&y){let e=_.map(e=>w(e,g[0])),t=e.length===1?`:00`:``;O=b?`*-*-* ${e.join(`,`)}${t}`:`${D} ${e.join(`,`)}${t}`}else O=`表达式较复杂（多项分钟 × 多项小时），建议改成「每小时/每 N 分钟」的粗粒度，或在脚本里自己判断`;let k=g.length*_.length,A=b&&v?`每天 ${_.map(e=>h(e)).join(`/`)} 点 ${g.map(h).join(`/`)} 分，共 ${k} 次`:`${T.join(`、`)} ${_.map(h).join(`/`)}:${g.map(h).join(`/`)}，每周 ${k} 次`;return{error:``,calendar:O,human:A,next:`${g.length}×${_.length}`}},[e]),T=`[Unit]
Description=定时任务 ${n}

[Timer]
OnCalendar=${w.calendar||`*-*-* 03:30:00`}
Persistent=true

[Install]
WantedBy=timers.target`,E=`[Unit]
Description=${n} 执行脚本

[Service]
Type=oneshot
User=${x}
WorkingDirectory=${y}
ExecStart=${_}`,D=`# 1. 写入单元文件
sudo tee /etc/systemd/system/${n}.timer > /dev/null <<'EOF'
${T}
EOF

sudo tee /etc/systemd/system/${n}.service > /dev/null <<'EOF'
${E}
EOF

# 2. 重新加载并启用
sudo systemctl daemon-reload
sudo systemctl enable --now ${n}.timer

# 3. 查看下次触发时间与日志
systemctl list-timers ${n}.timer
journalctl -u ${n}.service -n 50 --no-pager`;return f.jsxs(i,{title:`Cron 转 systemd Timer`,description:`Linux 上 cron 精度只到分钟、失败无日志，换成 timer 能 Persistent 补跑、能查 journal`,children:[f.jsxs(a,{title:`参数`,children:[f.jsxs(`div`,{className:`row`,style:{gap:12,flexWrap:`wrap`,alignItems:`flex-end`},children:[f.jsx(s,{label:`crontab 表达式`,inline:!0,hint:`分 时 日 月 周`,children:f.jsx(c,{value:e,onChange:t,ariaLabel:`cron`,style:{minWidth:220}})}),f.jsx(s,{label:`单元名`,inline:!0,children:f.jsx(c,{value:n,onChange:g,ariaLabel:`单元名`})})]}),f.jsxs(`div`,{className:`row`,style:{gap:12,flexWrap:`wrap`,alignItems:`flex-end`,marginTop:12},children:[f.jsx(s,{label:`命令`,inline:!0,children:f.jsx(c,{value:_,onChange:v,ariaLabel:`命令`,style:{minWidth:260}})}),f.jsx(s,{label:`工作目录`,inline:!0,children:f.jsx(c,{value:y,onChange:b,ariaLabel:`工作目录`})}),f.jsx(s,{label:`运行用户`,inline:!0,children:f.jsx(c,{value:x,onChange:S,ariaLabel:`运行用户`})})]})]}),f.jsx(a,{title:`解析`,children:w.error?f.jsx(`p`,{style:{margin:0,color:`var(--danger)`,fontSize:13.5},children:w.error}):f.jsx(`table`,{className:`data-table`,children:f.jsxs(`tbody`,{children:[f.jsxs(`tr`,{children:[f.jsx(`td`,{style:{width:150},children:`OnCalendar`}),f.jsx(`td`,{className:`mono`,children:w.calendar})]}),f.jsxs(`tr`,{children:[f.jsx(`td`,{children:`含义`}),f.jsx(`td`,{children:w.human})]}),f.jsxs(`tr`,{children:[f.jsx(`td`,{children:`时间点数量`}),f.jsx(`td`,{className:`mono`,children:w.next})]})]})})}),f.jsx(a,{title:`${n}.timer`,action:f.jsx(l,{variant:`ghost`,onClick:()=>u(T).then(e=>C(e?`已复制`:`复制失败`,e?`success`:`error`)),children:`复制`}),children:f.jsx(o,{value:T,rows:10})}),f.jsx(a,{title:`${n}.service`,action:f.jsx(l,{variant:`ghost`,onClick:()=>u(E).then(e=>C(e?`已复制`:`复制失败`,e?`success`:`error`)),children:`复制`}),children:f.jsx(o,{value:E,rows:8})}),f.jsxs(a,{title:`部署命令`,action:f.jsx(l,{variant:`ghost`,onClick:()=>u(D).then(e=>C(e?`已复制`:`复制失败`,e?`success`:`error`)),children:`复制`}),children:[f.jsx(o,{value:D,rows:14}),f.jsxs(`p`,{className:`faint`,style:{marginTop:10,lineHeight:1.8},children:[f.jsx(`code`,{className:`mono`,children:`Persistent=true`}),` 让机器关机错过的任务在开机后补跑一次；`,f.jsx(`code`,{className:`mono`,children:`OnCalendar`}),` 的星期用 `,f.jsx(`code`,{className:`mono`,children:`Mon..Fri`}),` 或 `,f.jsx(`code`,{className:`mono`,children:`Mon,Wed`}),` 表示， 用 `,f.jsx(`code`,{className:`mono`,children:`systemd-analyze calendar "*-*-* 03:30:00"`}),` 可以先验证再启用。`]})]})]})}export{g as default};