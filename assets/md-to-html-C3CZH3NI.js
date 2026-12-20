import{a as e,i as t,o as n,t as r}from"./index-CbXG_JFM.js";import{n as i,t as a}from"./Panel-BjYxnMol.js";import{a as o,c as s,n as c,o as l,t as u}from"./Controls-CrYw3FbF.js";import{t as d}from"./clipboard-CKY9DLfy.js";var f=n(e(),1),p=t(),m=e=>e.replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`),h=e=>{let t=m(e);return t=t.replace(/`([^`]+)`/g,`<code>$1</code>`),t=t.replace(/\*\*([^*]+)\*\*/g,`<strong>$1</strong>`),t=t.replace(/(^|[^*])\*([^*]+)\*/g,`$1<em>$2</em>`),t=t.replace(/~~([^~]+)~~/g,`<del>$1</del>`),t=t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,`<a href="$2">$1</a>`)};function g(){let[e,t]=f.useState(`# 标题一

普通段落，支持 **加粗**、*斜体*、\`行内代码\` 与 [链接](https://example.com)。

## 列表

- 第一项
- 第二项
  - 嵌套项

1. 有序一
2. 有序二

> 引用文字

\`\`\`js
const a = 1
\`\`\`

| 列 A | 列 B |
| --- | --- |
| 1 | 2 |`),[n,g]=f.useState(`fragment`),_=r(),v=f.useMemo(()=>{let t=e.replace(/\r\n/g,`
`).split(`
`),r=[],i=0,a=!1,o=[],s=null,c=[],l=()=>{s&&=(r.push(`</${s}>`),null)},u=()=>{if(c.length===0)return;let e=c.filter(e=>!/^\|[\s:|-]+\|$/.test(e.trim())).map(e=>e.trim().replace(/^\||\|$/g,``).split(`|`).map(e=>e.trim()));if(e.length>0){if(r.push(`<table>`),r.push(`<thead><tr>`+e[0].map(e=>`<th>${h(e)}</th>`).join(``)+`</tr></thead>`),e.length>1){r.push(`<tbody>`);for(let t of e.slice(1))r.push(`<tr>`+t.map(e=>`<td>${h(e)}</td>`).join(``)+`</tr>`);r.push(`</tbody>`)}r.push(`</table>`)}c=[]};for(;i<t.length;i++){let e=t[i];if(/^```/.test(e.trim())){a?(r.push(`<pre><code>${m(o.join(`
`))}</code></pre>`),o=[],a=!1):(l(),u(),a=!0);continue}if(a){o.push(e);continue}if(/^\s*\|.*\|/.test(e)){l(),c.push(e);continue}u();let n=e.trim();if(n===``){l();continue}let d=/^(#{1,6})\s+(.*)$/.exec(n);if(d){l();let e=d[1].length;r.push(`<h${e}>${h(d[2])}</h${e}>`);continue}if(/^>\s?/.test(n)){l(),r.push(`<blockquote>${h(n.replace(/^>\s?/,``))}</blockquote>`);continue}let f=/^[-*+]\s+(.*)$/.exec(n);if(f){s!==`ul`&&(l(),r.push(`<ul>`),s=`ul`),r.push(`<li>${h(f[1])}</li>`);continue}let p=/^\d+[.)]\s+(.*)$/.exec(n);p?(s!==`ol`&&(l(),r.push(`<ol>`),s=`ol`),r.push(`<li>${h(p[1])}</li>`)):/^(---|\*\*\*|___)$/.test(n)?(l(),r.push(`<hr />`)):(l(),r.push(`<p>${h(n)}</p>`))}a&&o.length&&r.push(`<pre><code>${m(o.join(`
`))}</code></pre>`),u(),l();let d=r.join(`
`);return{ok:!0,output:n===`page`?`<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>文档</title>
<style>
body{max-width:760px;margin:40px auto;padding:0 16px;font:16px/1.7 system-ui,sans-serif;color:#222}
code{background:#f4f4f5;padding:2px 5px;border-radius:4px}
pre{background:#f4f4f5;padding:12px;overflow:auto;border-radius:6px}
table{border-collapse:collapse}
th,td{border:1px solid #ddd;padding:6px 10px}
blockquote{border-left:3px solid #ddd;margin:0;padding-left:12px;color:#666}
</style>
</head>
<body>
${d}
</body>
</html>`:d,blocks:r.length}},[e,n]);return p.jsxs(i,{title:`Markdown 转 HTML`,description:`把标题、列表、引用、代码块、表格、行内样式等基础 Markdown 语法转成 HTML 片段或整页。`,children:[p.jsxs(a,{title:`输出`,children:[p.jsx(c,{label:`输出形态`,children:p.jsx(l,{value:n,onChange:e=>g(e),options:[{value:`fragment`,label:`HTML 片段`},{value:`page`,label:`完整页面`}]})}),p.jsx(c,{label:`Markdown`,children:p.jsx(s,{value:e,onChange:t,rows:12,placeholder:`# 标题`})})]}),p.jsx(a,{title:`统计`,children:p.jsxs(`div`,{className:`row`,style:{gap:10,flexWrap:`wrap`},children:[p.jsxs(`span`,{className:`chip chip-ok mono`,children:[v.blocks,` 个块级元素`]}),p.jsxs(`span`,{className:`chip mono`,children:[v.output.length,` 字符输出`]})]})}),p.jsx(a,{title:`HTML 结果`,action:p.jsx(u,{onClick:()=>{d(v.output),_(`已复制`,`success`)},children:`复制`}),children:p.jsx(o,{value:v.output,rows:16})}),p.jsx(a,{title:`说明`,children:p.jsxs(`ul`,{className:`faint`,style:{margin:0,paddingLeft:18,lineHeight:1.9},children:[p.jsx(`li`,{children:`所有文本先做 HTML 转义再套标签，粘进来的原始标签不会生效，避免 XSS。`}),p.jsx(`li`,{children:`支持 # 1–6 级标题、有序 / 无序列表、引用、代码块、表格、分隔线与行内加粗斜体删除线链接。`}),p.jsx(`li`,{children:`完整页面模式自带一套简洁的阅读样式，可直接存成 .html 打开预览。`})]})})]})}export{g as default};