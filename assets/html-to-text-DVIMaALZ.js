import{a as e,i as t,o as n,t as r}from"./index-Dl6Z6xiH.js";import{n as i,t as a}from"./Panel-6Vd2TskK.js";import{a as o,c as s,o as c,t as l}from"./Controls-Ddlp3qzv.js";import{t as u}from"./clipboard-CKY9DLfy.js";var d=n(e(),1),f=t(),p=`<h2>季度总结</h2>
<p>本季度共上线 <strong>14</strong> 个工具，详见 <a href="https://example.com/report">报告</a>。</p>
<ul><li>修复 32 个问题</li><li>新增 5 个渠道</li></ul>
<style>.x{color:red}</style>`,m=new Set([`P`,`DIV`,`SECTION`,`ARTICLE`,`HEADER`,`FOOTER`,`BLOCKQUOTE`,`PRE`,`TABLE`,`TR`,`H1`,`H2`,`H3`,`H4`,`H5`,`H6`,`HR`]);function h(){let[e,t]=d.useState(p),[n,h]=d.useState(`keep`),[g,_]=d.useState(`keep`),v=r(),y=d.useMemo(()=>{let t=e.trim();if(!t)return{text:``,stats:{chars:0,words:0,lines:0,links:0}};let r=new DOMParser().parseFromString(t,`text/html`);r.querySelectorAll(`script, style, noscript, template`).forEach(e=>e.remove());let i=[],a=0,o=e=>{if(e.nodeType===3){i.push((e.textContent??``).replace(/\s+/g,` `));return}if(e.nodeType!==1)return;let t=e,r=t.tagName;if(r===`BR`){i.push(`
`);return}if(r===`A`&&n===`keep`){let e=t.getAttribute(`href`)??``,n=(t.textContent??``).replace(/\s+/g,` `).trim();if(e&&!e.startsWith(`#`)&&!e.startsWith(`javascript:`)){a+=1,i.push(`${n} (${e})`);return}}if(r===`IMG`){let e=t.getAttribute(`alt`)?.trim();e&&i.push(`[图片: ${e}]`);return}if(r===`LI`){i.push(`
`),g===`keep`&&i.push(`· `),t.childNodes.forEach(o),i.push(`
`);return}let s=m.has(r);s&&i.push(`
`),t.childNodes.forEach(o),s&&i.push(`
`)};r.body.childNodes.forEach(o);let s=i.join(``);s=s.replace(/[ \t]+/g,` `).replace(/ *\n */g,`
`).replace(/\n{3,}/g,`

`).trim();let c=s.split(/\s+/).filter(Boolean).length;return{text:s,stats:{chars:s.length,words:c,lines:s?s.split(`
`).length:0,links:a}}},[e,n,g]);return f.jsxs(i,{title:`HTML 转纯文本`,description:`复制网页源码后想去掉标签只留正文，连实体字符一起还原`,children:[f.jsxs(a,{title:`HTML 源码`,children:[f.jsx(s,{value:e,onChange:t,rows:9,placeholder:`粘贴 HTML 片段或整页源码`,mono:!0}),f.jsxs(`div`,{className:`row`,style:{marginTop:12,gap:12,flexWrap:`wrap`},children:[f.jsx(c,{value:n,onChange:e=>h(String(e)),options:[{value:`keep`,label:`链接保留地址`},{value:`drop`,label:`只留文字`}]}),f.jsx(c,{value:g,onChange:e=>_(String(e)),options:[{value:`keep`,label:`列表加 ·`},{value:`drop`,label:`不加符号`}]})]})]}),f.jsxs(a,{title:`纯文本`,action:f.jsx(l,{variant:`ghost`,disabled:!y.text,onClick:()=>u(y.text).then(e=>v(e?`已复制`:`复制失败`,e?`success`:`error`)),children:`复制`}),children:[f.jsx(o,{value:y.text,rows:14,placeholder:`结果`}),f.jsx(`table`,{className:`data-table`,style:{marginTop:12},children:f.jsxs(`tbody`,{children:[f.jsxs(`tr`,{children:[f.jsx(`td`,{style:{width:150},children:`字符 / 词 / 行`}),f.jsxs(`td`,{className:`mono`,children:[y.stats.chars,` / `,y.stats.words,` / `,y.stats.lines]})]}),f.jsxs(`tr`,{children:[f.jsx(`td`,{children:`提取到的链接`}),f.jsxs(`td`,{className:`mono`,children:[y.stats.links,` 个`]})]})]})})]}),f.jsx(a,{title:`处理规则`,children:f.jsx(o,{rows:6,value:`· 删除 script / style / noscript / template，避免把 CSS 与 JS 混进正文
· span、b、i 等行内标签直接去掉，只留其中文字
· 段落、标题、div、表格行之间补空行（连续空行压缩为一个）
· <br> 保留换行，li 单独成行，img 取 alt 写成 [图片: alt]
· &nbsp; &amp; &#20013; 等实体自动还原成真实字符`})})]})}export{h as default};