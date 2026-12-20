import{a as e,i as t,o as n,t as r}from"./index-B_jv0TfM.js";import{a as i,c as a,l as o,n as s,o as c,r as l,t as u,u as d}from"./Controls-CucFRZ72.js";import{t as f}from"./clipboard-CKY9DLfy.js";var p=n(e(),1),m={options:`_options_1kmar_1`,error:`_error_1kmar_9`},h=t();function g(e){return Array.isArray(e)?`[${e.map(g).join(`,`)}]`:e&&typeof e==`object`?`{${Object.keys(e).sort().map(t=>`${JSON.stringify(t)}:${g(e[t])}`).join(`,`)}}`:JSON.stringify(e)??`undefined`}function _(e){let t=e.replace(/[^a-zA-Z0-9]+/g,` `).trim();if(!t)return`Item`;let n=t.split(` `).filter(Boolean).map(e=>e.charAt(0).toUpperCase()+e.slice(1)).join(``);return/^[0-9]/.test(n)?`T${n}`:n}function v(e,t){if(!t.has(e))return e;let n=2;for(;t.has(`${e}${n}`);)n++;return`${e}${n}`}function y(e){return/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(e)?e:`'${e.replace(/'/g,`\\'`)}'`}function b(e,t,n){if(e===null)return`null`;if(Array.isArray(e)){if(e.length===0)return`unknown[]`;let r=Array.from(new Set(e.map(e=>b(e,t,n))));return r.length===1?r[0].includes(`|`)?`Array<${r[0]}>`:`${r[0]}[]`:`Array<${r.join(` | `)}>`}switch(typeof e){case`string`:return`string`;case`number`:return`number`;case`boolean`:return`boolean`;case`object`:return x(e,t,n);default:return`unknown`}}function x(e,t,n){let r=g(e),i=n.cache.get(r);if(i)return i;let a=v(_(t),n.used);n.used.add(a),n.cache.set(r,a);let o=[];n.interfaces.push({name:a,body:o});for(let[t,r]of Object.entries(e))o.push(`  ${y(t)}: ${b(r,t,n)};`);return a}function S(e,t,n){let r=JSON.parse(e),i={interfaces:[],used:new Set,cache:new Map},a=_(t)||`Root`,o=()=>i.interfaces.map(e=>function(e,t){return t===`interface`?`export interface ${e.name} {
${e.body.join(`
`)}
}`:`export type ${e.name} = {
${e.body.join(`
`)}
}`}(e,n));if(Array.isArray(r)){let e=b(r,`${a}Item`,i);return[...o(),`export type ${a} = ${e}`].join(`

`)}return r&&typeof r==`object`?(x(r,a,i),o().join(`

`)):`export type ${a} = ${b(r,a,i)}`}var C=`{
  "id": 1024,
  "name": "ToolHub",
  "active": true,
  "tags": ["tool", "web"],
  "owner": { "name": "qqbn", "email": "hi@example.com" },
  "items": [{ "sku": "A-1", "price": 19.9 }]
}`;function w(){let[e,t]=p.useState(``),[n,g]=p.useState(`Root`),[_,v]=p.useState(`interface`),y=r(),{output:b,error:x}=p.useMemo(()=>{if(!e.trim())return{output:``,error:``};try{return{output:S(e,n,_),error:``}}catch(e){return{output:``,error:e instanceof Error?e.message:`JSON 解析失败`}}},[e,n,_]);return h.jsxs(d,{title:`JSON 转 TypeScript`,description:`把 JSON 数据粘贴进来，自动推断类型并生成可直接使用的 TS 定义`,children:[h.jsxs(o,{title:`JSON 输入`,action:h.jsxs(`div`,{className:`row`,children:[h.jsx(u,{variant:`ghost`,onClick:()=>t(C),children:`填入示例`}),h.jsx(u,{variant:`ghost`,onClick:()=>t(``),children:`清空`})]}),children:[h.jsx(a,{value:e,onChange:t,placeholder:C,rows:10}),h.jsxs(`div`,{className:m.options,children:[h.jsx(s,{label:`根类型名`,children:h.jsx(l,{value:n,onChange:g,placeholder:`Root`,ariaLabel:`根类型名`,style:{width:140}})}),h.jsx(s,{label:`声明方式`,children:h.jsx(c,{value:_,onChange:v,options:[{value:`interface`,label:`interface`},{value:`type`,label:`type`}]})})]}),x&&h.jsxs(`div`,{className:m.error,children:[`✗ `,x]})]}),h.jsx(o,{title:`TypeScript 定义`,action:h.jsx(u,{disabled:!b,onClick:async()=>{await f(b)?y(`已复制类型定义`,`success`):y(`复制失败`,`error`)},children:`复制`}),children:h.jsx(i,{value:b,rows:16,placeholder:`生成的 TypeScript 会显示在这里…`})})]})}export{w as default};