import{a as e,i as t,o as n,t as r}from"./index-BGRFfFAc.js";import{n as i,t as a}from"./Panel-8iMPykS7.js";import{a as o,c as s,n as c,o as l,t as u}from"./Controls-C6i4X8GD.js";import{t as d}from"./clipboard-CKY9DLfy.js";var f=n(e(),1),p=t(),m={php:`PHP 数组`,js:`JS 数组`,ts:`TS 常量数组`,python:`Python 列表`,go:`Go 切片`,java:`Java String[]`},h=(e,t)=>e.replace(/\\/g,`\\\\`).replace(new RegExp(t,`g`),`\\${t}`);function g(){let[e,t]=f.useState(`apple
banana
"cherry"
it's ok
中文项`),[n,g]=f.useState(`php`),[_,v]=f.useState(`items`),[y,b]=f.useState(`4`),x=r(),S=f.useMemo(()=>e.replace(/\r\n?/g,`
`).split(`
`).map(e=>e.replace(/^\s+|\s+$/g,``)).filter(Boolean),[e]),C=Math.max(2,Math.min(8,Number(y)||4)),w=f.useMemo(()=>{let e=` `.repeat(C);if(!S.length)return`（没有有效行）`;switch(n){case`php`:{let t=S.map(t=>`${e}'${h(t,`'`)}',`).join(`
`);return`$${_||`items`} = [
${t}
];`}case`js`:{let t=S.map(t=>`${e}'${h(t,`'`)}',`).join(`
`);return`const ${_||`items`} = [
${t}
]`}case`ts`:{let t=S.map(t=>`${e}'${h(t,`'`)}',`).join(`
`);return`const ${_||`items`}: readonly string[] = [
${t}
] as const`}case`python`:{let t=S.map(t=>`${e}'${h(t,`'`)}',`).join(`
`);return`${_||`items`} = [
${t}
]`}case`go`:{let t=S.map(t=>`${e}"${h(t,`"`)}",`).join(`
`);return`${_||`items`} := []string{
${t}
}`}case`java`:{let t=S.map(t=>`${e}"${h(t,`"`)}",`).join(`
`);return`String[] ${_||`items`} = {
${t}
};`}default:return``}},[S,n,_,C]);return p.jsxs(i,{title:`字符串转代码字面量`,description:`把多行文本直接生成为 PHP / JS / TS / Python / Go / Java 的字符串数组代码。`,children:[p.jsxs(a,{title:`目标语言`,children:[p.jsx(l,{value:n,onChange:e=>g(e),options:Object.keys(m).map(e=>({value:e,label:m[e]}))}),p.jsxs(`div`,{className:`grid2`,style:{marginTop:10},children:[p.jsx(c,{label:`变量名`,children:p.jsx(`input`,{className:`mono`,value:_,onChange:e=>v(e.target.value.replace(/[^A-Za-z0-9_$]/g,``)),style:{width:`100%`,padding:`8px 10px`,borderRadius:`var(--radius-sm)`,border:`1px solid var(--border)`,background:`var(--surface-2)`,color:`var(--text)`},"aria-label":`变量名`})}),p.jsx(c,{label:`缩进空格数`,hint:`2 – 8`,children:p.jsx(`input`,{type:`number`,min:2,max:8,value:y,onChange:e=>b(e.target.value),style:{width:`100%`,padding:`8px 10px`,borderRadius:`var(--radius-sm)`,border:`1px solid var(--border)`,background:`var(--surface-2)`,color:`var(--text)`},"aria-label":`缩进空格数`})})]})]}),p.jsx(a,{title:`数据来源`,children:p.jsx(c,{label:`每行一个字符串`,hint:`共 ${S.length} 项；会自动转义引号与反斜杠`,children:p.jsx(s,{value:e,onChange:t,rows:10})})}),p.jsx(a,{title:`生成代码`,action:p.jsx(u,{onClick:()=>{d(w),x(`已复制`,`success`)},children:`复制`}),children:p.jsx(o,{value:w,rows:14})}),p.jsx(a,{title:`说明`,children:p.jsxs(`ul`,{className:`faint`,style:{margin:0,paddingLeft:18,lineHeight:1.9},children:[p.jsx(`li`,{children:`PHP / JS / TS / Python 用单引号，Go / Java 用双引号，各自转义对应引号与反斜杠。`}),p.jsx(`li`,{children:`每项末尾都会加逗号，方便以后继续追加元素。`}),p.jsx(`li`,{children:`Go 用 := 声明局部切片；如果要在包级声明，把 := 改成 = 并加 var。`})]})})]})}export{g as default};