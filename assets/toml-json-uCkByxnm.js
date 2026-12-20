import{a as e,i as t,o as n,t as r}from"./index-CbXG_JFM.js";import{n as i,t as a}from"./Panel-BjYxnMol.js";import{a as o,c as s,o as c,t as l}from"./Controls-CrYw3FbF.js";import{t as u}from"./clipboard-CKY9DLfy.js";var d=n(e(),1),f=t(),p=`# 应用配置
title = "ToolHub"
version = "1.2.0"
enabled = true
max_retry = 3
ratio = 0.75
tags = ["dev", "web"]

[server]
host = "0.0.0.0"
ports = [80, 443]
log = { level = "info", rotate = "daily" }

[[jobs]]
name = "backup"
cron = "0 3 * * *"

[[jobs]]
name = "clean"
cron = "0 4 * * *"
`,m=`{
  "title": "ToolHub",
  "server": {
    "host": "0.0.0.0",
    "ports": [80, 443]
  },
  "jobs": [
    { "name": "backup", "cron": "0 3 * * *" },
    { "name": "clean", "cron": "0 4 * * *" }
  ]
}`,h=class extends Error{};function g(e,t){let n=t;for(;n<e.length&&(e[n]===` `||e[n]===`	`||e[n]===`
`||e[n]===`\r`);)n++;return n}function _(e,t){let n=e.startsWith(`"""`,t),r=t+(n?3:1),i=``;for(;r<e.length;){if(n&&e.startsWith(`"""`,r))return[i,r+3];if(!n&&e[r]===`"`)return[i,r+1];if(!n&&e[r]===`
`)throw new h(`字符串未闭合：缺少结尾的双引号`);if(e[r]===`\\`){let t=e[r+1],a={n:`
`,t:`	`,r:`\r`,'"':`"`,"\\":`\\`,b:`\b`,f:`\f`};if(t===`u`){i+=String.fromCharCode(parseInt(e.slice(r+2,r+6),16)),r+=6;continue}if(t===`U`){i+=String.fromCodePoint(parseInt(e.slice(r+2,r+10),16)),r+=10;continue}if(t===`n`&&n){i+=`
`,r+=2;continue}if(t in a){i+=a[t],r+=2;continue}i+=t??``,r+=2}else i+=e[r],r++}throw new h(`字符串未闭合`)}function v(e,t){let n=e.startsWith(`'''`,t),r=t+(n?3:1),i=n?`'''`:`'`,a=e.indexOf(i,r);if(a<0)throw new h(`字面量字符串未闭合`);return[e.slice(r,a),a+i.length]}function y(e){let t=e.trim();if(t===`true`)return!0;if(t===`false`)return!1;let n=t.replace(/_/g,``);if(/^[+-]?0x[0-9a-f]+$/i.test(n))return(n.startsWith(`-`)?-1:1)*parseInt(n.replace(/^[+-]?0x/i,``),16);if(/^[+-]?0o[0-7]+$/i.test(n))return(n.startsWith(`-`)?-1:1)*parseInt(n.replace(/^[+-]?0o/i,``),8);if(/^[+-]?0b[01]+$/i.test(n))return(n.startsWith(`-`)?-1:1)*parseInt(n.replace(/^[+-]?0b/i,``),2);if(/^[+-]?(inf|nan)$/i.test(n))return n.replace(/[+-]/,``).toLowerCase()===`nan`?NaN:n.startsWith(`-`)?-1/0:1/0;if(/^[+-]?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(n))return Number(n);if(/^\d{4}-\d{2}-\d{2}([T ].*)?$/.test(t)||/^\d{2}:\d{2}(:\d{2})?/.test(t))return t;throw new h(`无法识别的值：${t}`)}function b(e,t){let n=g(e,t),r=e[n];if(r===`"`)return _(e,n);if(r===`'`)return v(e,n);if(r===`[`){let t=[];for(n++;;){if(n=g(e,n),e[n]===`]`)return[t,n+1];let[r,i]=b(e,n);if(t.push(r),n=g(e,i),e[n]===`,`)n++;else{if(e[n]===`]`)return[t,n+1];throw new h(`数组格式错误：缺少逗号或右方括号`)}}}if(r===`{`){let t={};for(n++;;){if(n=g(e,n),e[n]===`}`)return[t,n+1];let r=n;for(;n<e.length&&e[n]!==`=`&&e[n]!==`
`;)n++;let i=e.slice(r,n).trim().replace(/^["']|["']$/g,``);if(e[n]!==`=`)throw new h(`内联表格式错误：缺少等号`);let[a,o]=b(e,n+1);if(t[i]=a,n=g(e,o),e[n]===`,`)n++;else{if(e[n]===`}`)return[t,n+1];throw new h(`内联表格式错误：缺少逗号或右花括号`)}}}let i=n;for(;i<e.length&&!`,]}
\r`.includes(e[i]);)i++;return[y(e.slice(n,i)),i]}function x(e){let t=!1,n=!1;for(let r=0;r<e.length;r++){let i=e[r];if(i===`\\`&&t)r++;else if(i===`"`&&!n)t=!t;else if(i===`'`&&!t)n=!n;else if(i===`#`&&!t&&!n)return e.slice(0,r)}return e}function S(e){return e.split(`.`).map(e=>e.trim().replace(/^["']|["']$/g,``)).filter(Boolean)}function C(e,t){let n=e;for(let e of t){let t=n[e];if(Array.isArray(t))n=t[t.length-1]??{};else if(t&&typeof t==`object`)n=t;else{let t={};n[e]=t,n=t}}return n}function w(e,t){let n=C(e,t.slice(0,-1)),r=t[t.length-1],i=n[r];Array.isArray(i)||(n[r]=[]);let a=n[r],o={};return a.push(o),o}function T(e){let t={},n=t,r=e.replace(/\r\n?/g,`
`).split(`
`);for(let e=0;e<r.length;e++){let i=x(r[e]).trim();if(!i)continue;if(i.startsWith(`[[`)&&i.endsWith(`]]`)){n=w(t,S(i.slice(2,-2)));continue}if(i.startsWith(`[`)&&i.endsWith(`]`)){n=C(t,S(i.slice(1,-1)));continue}let a=i.indexOf(`=`);if(a<0)throw new h(`第 ${e+1} 行缺少等号：${i}`);let o=S(i.slice(0,a)),s=i.slice(a+1),c=e=>{let t=e.trim();if(t.startsWith(`"""`)&&!t.endsWith(`"""`)||t.startsWith(`'''`)&&!t.endsWith(`'''`))return!0;let n=0,r=!1;for(let e=0;e<t.length;e++){let i=t[e];i===`\\`&&r?e++:i===`"`?r=!r:!r&&i===`[`?n++:!r&&i===`]`&&n--}return n>0};for(;c(s)&&e+1<r.length;)e++,s+=`
${x(r[e])}`;let[l,u]=b(s,0),d=s.slice(u).trim();if(d&&d!==`,`)throw new h(`第 ${e+1} 行有多余内容：${d}`);C(n,o.slice(0,-1))[o[o.length-1]]=l}return t}function E(e){return typeof e==`object`&&!!e&&!Array.isArray(e)}function D(e){return/^[A-Za-z0-9_-]+$/.test(e)?e:JSON.stringify(e)}function O(e){return e===null?`""`:typeof e==`string`?JSON.stringify(e):typeof e==`number`?Number.isNaN(e)?`nan`:Number.isFinite(e)?String(e):e>0?`inf`:`-inf`:typeof e==`boolean`?String(e):Array.isArray(e)?`[${e.map(O).join(`, `)}]`:`{ ${Object.entries(e).map(([e,t])=>`${D(e)} = ${O(t)}`).join(`, `)} }`}function k(e,t=[],n=``){let r=[],i=[],a=[];for(let[t,n]of Object.entries(e))E(n)||Array.isArray(n)&&n.length>0&&n.every(E)?a.push({key:t,value:n}):i.push(`${D(t)} = ${O(n)}`);let o=[t.length?n===`aot`?`[[${t.map(D).join(`.`)}]]`:`[${t.map(D).join(`.`)}]`:``,...i].filter(Boolean).join(`
`);o&&r.push(o);for(let e of a){let n=[...t,e.key];if(E(e.value))r.push(k(e.value,n,`table`));else for(let t of e.value)r.push(k(t,n,`aot`))}return r.join(`

`)}function A(){let e=r(),[t,n]=d.useState(`toml`),[h,g]=d.useState(p),_=d.useMemo(()=>{try{if(!h.trim())return{output:``,error:``};if(t===`toml`){let e=T(h);return{output:JSON.stringify(e,null,2),error:``}}let e=JSON.parse(h);return E(e)?{output:k(e).trim(),error:``}:{output:``,error:`顶层必须是对象（TOML 没有数组根节点）`}}catch(e){return{output:``,error:e instanceof Error?e.message:String(e)}}},[t,h]);return f.jsxs(i,{title:`TOML ↔ JSON 转换`,description:`Cargo.toml、pyproject.toml 这类配置和 JSON 互转，浏览器本地解析，不上传`,children:[f.jsxs(a,{title:`方向`,children:[f.jsx(c,{value:t,onChange:e=>{n(e),g(e===`toml`?p:m)},options:[{value:`toml`,label:`TOML → JSON`},{value:`json`,label:`JSON → TOML`}]}),f.jsxs(`div`,{className:`row`,style:{marginTop:10},children:[f.jsx(l,{variant:`ghost`,onClick:()=>g(t===`toml`?p:m),children:`填入示例`}),f.jsx(l,{variant:`ghost`,onClick:async()=>{if(!_.output){e(`没有可复制的结果`,`error`);return}let t=await u(_.output);e(t?`已复制结果`:`复制失败`,t?`success`:`error`)},children:`复制结果`})]})]}),f.jsx(a,{title:t===`toml`?`TOML 输入`:`JSON 输入`,children:f.jsx(s,{value:h,onChange:g,rows:14,placeholder:t===`toml`?`title = "demo"`:`{ "title": "demo" }`})}),f.jsx(a,{title:t===`toml`?`JSON 输出`:`TOML 输出`,action:_.error?f.jsx(`span`,{className:`chip`,style:{color:`var(--danger)`},children:`解析失败`}):f.jsx(`span`,{className:`chip chip-ok`,children:`转换成功`}),children:_.error?f.jsx(`div`,{style:{color:`var(--danger)`,fontSize:13,lineHeight:1.7},children:_.error}):f.jsx(o,{value:_.output,rows:16})}),f.jsx(a,{title:`支持范围`,children:f.jsxs(`ul`,{className:`faint`,style:{margin:0,paddingLeft:18,lineHeight:1.9,fontSize:13},children:[f.jsx(`li`,{children:"表 `[table]`、表数组 `[[array]]`、内联表 `{ a = 1 }`、嵌套数组、点号键 `a.b.c`。"}),f.jsx(`li`,{children:"基本字符串、字面量字符串、多行 `\"\"\"…\"\"\"` 与 `'''…'''`、`\\uXXXX` / `\\UXXXXXXXX` 转义。"}),f.jsx(`li`,{children:"十进制 / 十六进制 / 八进制 / 二进制整数（含下划线分隔）、浮点、`inf` / `nan`。"}),f.jsx(`li`,{children:"日期时间按字符串原样保留（如 `1979-05-27T07:32:00Z`），不做时区换算。"}),f.jsx(`li`,{children:"JSON 转 TOML 时，对象数组输出为 `[[table]]`；顶层数组无法表示，会直接报错。"})]})})]})}export{A as default};