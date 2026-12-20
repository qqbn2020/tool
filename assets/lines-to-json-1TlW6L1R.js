import{a as e,i as t,o as n,t as r}from"./index-BGRFfFAc.js";import{n as i,t as a}from"./Panel-8iMPykS7.js";import{a as o,c as s,n as c,o as l,t as u}from"./Controls-C6i4X8GD.js";import{t as d}from"./clipboard-CKY9DLfy.js";var f=n(e(),1),p=t(),m=e=>`'${e.replace(/\\/g,`\\\\`).replace(/'/g,`\\'`)}'`;function h(){let[e,t]=f.useState(`apple
banana
apple
orange
`),[n,h]=f.useState(!0),[g,_]=f.useState(!0),[v,y]=f.useState(!0),[b,x]=f.useState(`json`),S=r(),C=f.useMemo(()=>{let t=e.replace(/\r\n?/g,`
`).split(`
`);return g&&(t=t.map(e=>e.trim())),v&&(t=t.filter(e=>e!==``)),n&&(t=Array.from(new Set(t))),t},[e,n,g,v]),w=f.useMemo(()=>{if(!C.length)return`（没有有效行）`;switch(b){case`json`:return JSON.stringify(C,null,2);case`js`:return`const list = [
${C.map(e=>`  ${m(e)},`).join(`
`)}
]`;case`php`:return`<?php
return [
${C.map(e=>`    ${m(e)},`).join(`
`)}
];`;case`python`:return`items = [
${C.map(e=>`    '${e.replace(/'/g,`\\'`)}',`).join(`
`)}
]`;case`sql`:return`(${C.map(e=>m(e)).join(`, `)})`;case`csv`:return C.map(e=>/[",\n]/.test(e)?`"${e.replace(/"/g,`""`)}"`:e).join(`
`);default:return``}},[C,b]),T=f.useMemo(()=>{let e=C.reduce((e,t)=>e+t.length,0),t=C.reduce((e,t)=>Math.max(e,t.length),0);return{count:C.length,chars:e,longest:t}},[C]);return p.jsxs(i,{title:`行文本转数组`,description:`把多行文本转成 JSON 数组、JS / PHP / Python 数组、SQL IN 列表或 CSV。`,children:[p.jsxs(a,{title:`输出格式`,children:[p.jsx(l,{value:b,onChange:e=>x(e),options:[{value:`json`,label:`JSON`},{value:`js`,label:`JS`},{value:`php`,label:`PHP`},{value:`python`,label:`Python`},{value:`sql`,label:`SQL IN`},{value:`csv`,label:`CSV`}]}),p.jsxs(`div`,{className:`row`,style:{gap:8,marginTop:10,flexWrap:`wrap`},children:[p.jsxs(u,{variant:n?`primary`:`ghost`,onClick:()=>h(e=>!e),children:[`去重：`,n?`开`:`关`]}),p.jsxs(u,{variant:g?`primary`:`ghost`,onClick:()=>_(e=>!e),children:[`去首尾空格：`,g?`开`:`关`]}),p.jsxs(u,{variant:v?`primary`:`ghost`,onClick:()=>y(e=>!e),children:[`去空行：`,v?`开`:`关`]})]})]}),p.jsx(a,{title:`输入`,children:p.jsx(c,{label:`每行一个元素`,hint:`当前 ${T.count} 项，共 ${T.chars} 字，最长 ${T.longest} 字`,children:p.jsx(s,{value:e,onChange:t,rows:10})})}),p.jsx(a,{title:`生成代码`,action:p.jsx(u,{onClick:()=>{d(w),S(`已复制`,`success`)},children:`复制`}),children:p.jsx(o,{value:w,rows:14})}),p.jsx(a,{title:`说明`,children:p.jsxs(`ul`,{className:`faint`,style:{margin:0,paddingLeft:18,lineHeight:1.9},children:[p.jsx(`li`,{children:`去重按字符串完全匹配，区分大小写；顺序保留首次出现的位置。`}),p.jsx(`li`,{children:`PHP / Python 输出会转义单引号与反斜杠；SQL 输出直接给括号内的 IN 取值。`}),p.jsx(`li`,{children:`CSV 模式对含逗号、引号或换行的项自动加双引号并按 RFC 4180 转义。`})]})})]})}export{h as default};