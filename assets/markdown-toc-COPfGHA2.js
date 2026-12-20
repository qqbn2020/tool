import{a as e,i as t,o as n,t as r}from"./index-CuufarIo.js";import{n as i,t as a}from"./Panel-Deg1PEj6.js";import{a as o,c as s,n as c,o as l,r as u,t as d}from"./Controls-DpVmCZjC.js";import{t as f}from"./clipboard-CKY9DLfy.js";var p=n(e(),1),m=t(),h=e=>e.toLowerCase().replace(/`|\*|_|~|\[|\]|\(|\)/g,``).replace(/[^\p{L}\p{N}\s-]/gu,``).trim().replace(/\s+/g,`-`),g=e=>{let t=e.split(`
`),n=[],r=new Map,i=!1;return t.forEach((e,t)=>{if(/^\s*(```|~~~)/.test(e)){i=!i;return}if(i)return;let a=/^(#{1,6})\s+(.*)$/.exec(e.trim());if(!a)return;let o=a[2].replace(/#+\s*$/,``).trim(),s=h(o),c=r.get(s)??0;r.set(s,c+1),c>0&&(s=`${s}-${c}`),n.push({level:a[1].length,text:o,slug:s,line:t+1})}),n},_=(e,t,n)=>{let r=e.filter(e=>e.level<=t);if(r.length===0)return``;let i=Math.min(...r.map(e=>e.level)),a=[],o=[];for(let e of r){let t=e.level-i;for(a=a.slice(0,t+1);a.length<=t;)a.push(0);a[t]+=1;for(let e=t+1;e<a.length;e++)a[e]=0;let r=`  `.repeat(t),s=n?`${a[t]}.`:`-`;o.push(`${r}${s} [${e.text}](#${e.slug})`)}return o.join(`
`)};function v(){let[e,t]=p.useState(`# 工具箱说明

## 为什么纯前端

## 有哪些工具

### 编码类

### 数学类

## 常见问题

### 数据会上传吗

\`\`\`
# 代码块里的井号不算标题
\`\`\`
`),[n,h]=p.useState(`3`),[v,y]=p.useState(`dash`),b=r(),x=p.useMemo(()=>g(e),[e]),S=p.useMemo(()=>_(x,Math.max(1,Math.min(6,Number(n)||3)),v===`ordered`),[x,n,v]);return m.jsxs(i,{title:`Markdown 目录生成`,description:`自动扫标题生成锚点目录，层级缩进对齐，粘回文档开头就能用`,children:[m.jsxs(a,{title:`Markdown 原文`,action:m.jsx(d,{variant:`ghost`,onClick:()=>f(S).then(e=>b(e?`已复制目录`:`复制失败`,e?`success`:`error`)),children:`复制目录`}),children:[m.jsx(s,{value:e,onChange:t,rows:12,placeholder:`# 标题`}),m.jsxs(`div`,{className:`row`,style:{marginTop:12,gap:12,flexWrap:`wrap`,alignItems:`flex-end`},children:[m.jsx(c,{label:`最大层级`,inline:!0,hint:`含该层`,children:m.jsx(u,{value:n,onChange:h,type:`number`,min:1,max:6,ariaLabel:`最大层级`})}),m.jsx(l,{value:v,onChange:y,options:[{value:`dash`,label:`无序 -`},{value:`ordered`,label:`有序 1.`}]}),m.jsxs(`span`,{className:`faint`,children:[`共 `,x.length,` 个标题`]})]})]}),m.jsxs(a,{title:`目录`,children:[S?m.jsx(o,{value:S,rows:10}):m.jsx(`p`,{className:`faint`,style:{margin:0},children:`没有找到标题（行首 # 加空格才算）`}),m.jsx(`p`,{className:`faint`,style:{marginTop:10},children:`锚点按 GitHub 规则生成：小写、去掉标点、空格转连字符；同名标题自动加 -1、-2 后缀，和 GitHub 渲染结果一致。`})]}),x.length>0&&m.jsx(a,{title:`标题结构`,children:m.jsxs(`table`,{className:`data-table`,children:[m.jsx(`thead`,{children:m.jsxs(`tr`,{children:[m.jsx(`th`,{style:{width:60},children:`行`}),m.jsx(`th`,{style:{width:70},children:`层级`}),m.jsx(`th`,{children:`标题`}),m.jsx(`th`,{style:{width:240},children:`锚点`})]})}),m.jsx(`tbody`,{children:x.map(e=>m.jsxs(`tr`,{children:[m.jsx(`td`,{className:`faint`,children:e.line}),m.jsxs(`td`,{className:`mono`,children:[`H`,e.level]}),m.jsx(`td`,{style:{paddingLeft:12+(e.level-1)*12},children:e.text}),m.jsxs(`td`,{className:`mono faint`,children:[`#`,e.slug]})]},`${e.line}-${e.slug}`))})]})})]})}export{v as default};