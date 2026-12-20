import{a as e,i as t,o as n,t as r}from"./index-CuufarIo.js";import{n as i,t as a}from"./Panel-Deg1PEj6.js";import{a as o,c as s,n as c,o as l,t as u}from"./Controls-DpVmCZjC.js";import{t as d}from"./clipboard-CKY9DLfy.js";var f=n(e(),1),p=t(),m=e=>{let t=e.trim();return/^(true|yes|on)$/i.test(t)?!0:/^(false|no|off)$/i.test(t)?!1:/^-?\d+(\.\d+)?$/.test(t)?Number(t):t},h=e=>{let t={},n=t;for(let r of e.split(/\r?\n/)){let e=r.trim();if(!e||e.startsWith(`;`)||e.startsWith(`#`))continue;let i=e.match(/^\[(.+)\]$/);if(i){let e=i[1].trim(),r=t[e];n=r&&typeof r==`object`?r:{},t[e]=n;continue}let a=e.match(/^([^=:]+)[=:](.*)$/);if(!a)continue;let o=a[1].trim(),s=a[2].trim();n[o]=m(s)}return t},g=e=>{if(typeof e!=`object`||!e)throw Error(`JSON 顶层必须是对象`);let t=[],n=[],r=[];for(let[t,i]of Object.entries(e))i&&typeof i==`object`&&!Array.isArray(i)?r.push([t,i]):n.push([t,i]);for(let[e,r]of n)t.push(`${e}=${Array.isArray(r)?r.join(`,`):String(r)}`);for(let[e,n]of r){t.length&&t.push(``),t.push(`[${e}]`);for(let[e,r]of Object.entries(n))t.push(`${e}=${r&&typeof r==`object`?JSON.stringify(r):String(r)}`)}return t.join(`
`)},_=`; 应用配置
app_name = ToolHub
debug = true
version = 1.2

[database]
host = 127.0.0.1
port = 3306
pool_size = 20

[cache]
driver = redis
ttl = 3600
`;function v(){let[e,t]=f.useState(`toJson`),[n,m]=f.useState(_),v=r(),y=f.useMemo(()=>{try{if(e===`toJson`){let e=h(n);return{error:``,value:JSON.stringify(e,null,2),note:`数字与 true/false 会自动转成对应类型，其余保持字符串`}}return{error:``,value:g(JSON.parse(n)),note:`嵌套对象转成 [段落]，数组按逗号拼成一行`}}catch(e){return{error:e instanceof Error?e.message:`转换失败`,value:``,note:``}}},[e,n]);return p.jsxs(i,{title:`INI / Properties 转 JSON`,description:`老项目的 .ini、.properties 想搬进 JSON 配置，别再手抄一遍`,children:[p.jsxs(a,{title:`输入`,action:p.jsx(l,{value:e,onChange:e=>t(e),options:[{value:`toJson`,label:`INI → JSON`},{value:`toIni`,label:`JSON → INI`}]}),children:[p.jsx(c,{label:e===`toJson`?`INI / properties 内容`:`JSON`,hint:e===`toJson`?`; 或 # 开头为注释`:`顶层需为对象`,children:p.jsx(s,{value:n,onChange:m,rows:10,placeholder:e===`toJson`?`a=1`:`{"a":1}`})}),p.jsx(`div`,{className:`row`,style:{marginTop:12},children:p.jsx(u,{variant:`ghost`,onClick:()=>d(y.value).then(e=>v(e?`已复制`:`复制失败`,e?`success`:`error`)),children:`复制结果`})})]}),p.jsx(a,{title:`结果`,children:y.error?p.jsx(`p`,{className:`faint`,style:{margin:0,color:`var(--danger)`},children:y.error}):p.jsxs(p.Fragment,{children:[p.jsx(o,{value:y.value,rows:12}),p.jsx(`p`,{className:`faint`,style:{marginTop:10},children:y.note})]})})]})}export{v as default};