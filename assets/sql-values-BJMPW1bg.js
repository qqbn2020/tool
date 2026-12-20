import{a as e,i as t,o as n,t as r}from"./index-DQT476uB.js";import{n as i,t as a}from"./Panel-DtCLliBc.js";import{a as o,c as s,n as c,o as l,r as u,t as d}from"./Controls-CiMrGCSx.js";import{t as f}from"./clipboard-CKY9DLfy.js";var p=n(e(),1),m=t(),h=`1001
1002
1003
abc-9
张三`;function g(){let[e,t]=p.useState(h),[n,g]=p.useState(`in`),[_,v]=p.useState(`users`),[y,b]=p.useState(`id`),[x,S]=p.useState(`auto`),C=r(),w=p.useMemo(()=>{let t=e.split(/\r?\n/).map(e=>e.trim()).filter(e=>e!==``);if(t.length===0)return{error:`没有可用值`,value:``,numbers:0,strings:0};let r=e=>/^-?\d+(\.\d+)?$/.test(e),i=e=>x===`auto`&&r(e)?e:`'${e.replace(/'/g,`''`)}'`,a=t.filter(r).length,o=``;return o=n===`in`?`WHERE ${y||`id`} IN (
  ${t.map(i).join(`,
  `)}
)`:n===`insert`?`INSERT INTO ${_||`table_name`} (${y||`col`}) VALUES
  ${t.map(e=>`(${i(e)})`).join(`,
  `)};`:`WHERE ${y||`id`} IN (${t.map(()=>`?`).join(`, `)})

-- 参数（按顺序）：
${t.map((e,t)=>`-- ${t+1}. ${e}`).join(`
`)}`,{error:``,value:o,numbers:a,strings:t.length-a}},[e,n,_,y,x]);return m.jsxs(i,{title:`值列表转 SQL`,description:`从 Excel 粘一列 ID 出来，转成能直接跑的 IN / INSERT / 占位符`,children:[m.jsxs(a,{title:`输入`,action:m.jsx(l,{value:n,onChange:e=>g(e),options:[{value:`in`,label:`IN 列表`},{value:`insert`,label:`INSERT`},{value:`placeholder`,label:`占位符`}]}),children:[m.jsx(c,{label:`每行一个值`,hint:`首尾空格会去掉，空行忽略`,children:m.jsx(s,{value:e,onChange:t,rows:8,placeholder:`1001`})}),m.jsxs(`div`,{className:`row`,style:{marginTop:12,gap:12,flexWrap:`wrap`,alignItems:`flex-end`},children:[n!==`in`&&m.jsx(c,{label:`表名`,inline:!0,children:m.jsx(u,{value:_,onChange:v,placeholder:`users`,ariaLabel:`表名`})}),m.jsx(c,{label:`字段名`,inline:!0,children:m.jsx(u,{value:y,onChange:b,placeholder:`id`,ariaLabel:`字段名`})}),m.jsx(l,{value:x,onChange:e=>S(e),options:[{value:`auto`,label:`数字不加引号`},{value:`all`,label:`全部加引号`}]})]})]}),m.jsx(a,{title:`结果`,action:m.jsx(d,{variant:`ghost`,disabled:!w.value,onClick:()=>f(w.value).then(e=>C(e?`已复制`:`复制失败`,e?`success`:`error`)),children:`复制`}),children:w.error?m.jsx(`p`,{className:`faint`,style:{margin:0,color:`var(--danger)`},children:w.error}):m.jsxs(m.Fragment,{children:[m.jsx(o,{value:w.value,rows:12}),m.jsxs(`p`,{className:`faint`,style:{marginTop:10},children:[`识别为数字 `,w.numbers,` 个，文本 `,w.strings,` 个；单引号已按 SQL 规则翻倍。 上千条时 IN 会有长度与性能问题，改临时表或分批更稳。`]})]})})]})}export{g as default};