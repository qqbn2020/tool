import{a as e,i as t,o as n,t as r}from"./index-Dl6Z6xiH.js";import{n as i,t as a}from"./Panel-6Vd2TskK.js";import{a as o,c as s,n as c,o as l,r as u,t as d}from"./Controls-Ddlp3qzv.js";import{t as f}from"./clipboard-CKY9DLfy.js";var p=n(e(),1),m={options:`_options_9vgp6_1`,hint:`_hint_9vgp6_9`,error:`_error_9vgp6_15`},h=t();function g(e){let t=e.replace(/[^a-zA-Z0-9]+/g,` `).trim();if(!t)return`Item`;let n=t.split(` `).filter(Boolean).map(e=>e.charAt(0).toUpperCase()+e.slice(1)).join(``);return/^[0-9]/.test(n)?`T${n}`:n}function _(e){let t=g(e);return t.charAt(0).toLowerCase()+t.slice(1)}function v(e,t){if(!t.has(e))return e;let n=2;for(;t.has(`${e}${n}`);)n++;return`${e}${n}`}function y(e,t){if(e.kind===t.kind){if(e.kind===`array`&&t.kind===`array`)return{kind:`array`,item:y(e.item,t.item)};if(e.kind===`object`&&t.kind===`object`){let n=[...e.fields];for(let e of t.fields){let t=n.find(t=>t.key===e.key);t?t.node=y(t.node,e.node):n.push({...e})}return{kind:`object`,name:e.name,fields:n}}return e}return e.kind===`unknown`?t:t.kind===`unknown`?e:e.kind===`int`&&t.kind===`float`||e.kind===`float`&&t.kind===`int`?{kind:`float`}:e.kind===`array`&&t.kind===`array`?{kind:`array`,item:y(e.item,t.item)}:{kind:`unknown`}}function b(e,t,n){if(e==null)return{kind:`unknown`};if(Array.isArray(e))return e.length===0?{kind:`array`,item:{kind:`unknown`}}:{kind:`array`,item:e.map(e=>b(e,t,n)).reduce(y)};switch(typeof e){case`string`:return{kind:`string`};case`boolean`:return{kind:`bool`};case`number`:return Number.isInteger(e)?{kind:`int`}:{kind:`float`};case`object`:{let r=v(g(t),n.used);n.used.add(r);let i={kind:`object`,name:r,fields:[]};n.objects.push(i);for(let[t,r]of Object.entries(e))i.fields.push({key:t,node:b(r,t,n)});return i}default:return{kind:`unknown`}}}function x(e){switch(e.kind){case`string`:return`?string`;case`int`:return`?int`;case`float`:return`?float`;case`bool`:return`?bool`;case`array`:return`array`;case`object`:return`?${e.name}`;default:return`mixed`}}function S(e){return`<?php

declare(strict_types=1);

${e.map(e=>{let t=e.fields.map(({key:e,node:t})=>{let n=_(e),r=n===e?``:` // json: ${e}`;return t.kind===`array`?`    /** @var ${x(t.item).replace(`?`,``)}[] */
    public array $${n} = [];${r}`:`    public ${x(t)} $${n} = null;${r}`});return`class ${e.name}
{
${t.join(`
`)}
}`}).join(`

`)}
`}function C(e){switch(e.kind){case`string`:return`String`;case`int`:return`Long`;case`float`:return`Double`;case`bool`:return`Boolean`;case`array`:return`List<${e.item.kind===`unknown`?`Object`:C(e.item)}>`;case`object`:return e.name;default:return`Object`}}function w(e){let t=e.some(e=>e.fields.some(({node:e})=>e.kind===`array`)),n=e.map(e=>{let t=e.fields.map(({key:e,node:t})=>{let n=_(e),r=n===e?``:` // json: ${e}`;return`    private ${C(t)} ${n};${r}`});return`public class ${e.name} {
${t.join(`
`)}
}`});return`${t?`import java.util.List;

`:``}${n.join(`

`)}
`}function T(e){switch(e.kind){case`string`:return`string`;case`int`:return`int64`;case`float`:return`float64`;case`bool`:return`bool`;case`array`:return`[]${e.item.kind===`unknown`?`interface{}`:T(e.item)}`;case`object`:return`*${e.name}`;default:return`interface{}`}}function E(e){return`${e.map(e=>{let t=new Set,n=e.fields.map(({key:e,node:n})=>({name:function(e,t){let n=g(e);return t.has(n)&&(n=v(n,t)),t.add(n),n}(e,t),type:T(n),tag:`\`json:"${e}"\``})),r=Math.max(...n.map(e=>e.name.length),0),i=Math.max(...n.map(e=>e.type.length),0),a=n.map(e=>`	${e.name.padEnd(r+2)}${e.type.padEnd(i+2)}${e.tag}`);return`type ${e.name} struct {
${a.join(`
`)}
}`}).join(`

`)}
`}function D(e,t,n){let r=JSON.parse(e),i={objects:[],used:new Set},a=g(t)||`Root`,o=``;if(Array.isArray(r)){let e=b(r,`${a}Item`,i);o=`// 根节点为数组，元素类型：${e.kind===`array`?x(e.item).replace(`?`,``):`mixed`}

`}else if(r&&typeof r==`object`)b(r,a,i);else return`根节点不是对象或数组，无法生成实体类`;if(i.objects.length===0)return`没有可生成的字段`;switch(n){case`java`:return o+w(i.objects);case`go`:return o+E(i.objects);default:return o+S(i.objects)}}var O=`{
  "id": 1024,
  "user_name": "qqbn",
  "balance": 19.9,
  "active": true,
  "tags": ["tool", "web"],
  "owner": { "name": "qqbn", "email": "hi@example.com" },
  "items": [{ "sku": "A-1", "price": 19.9, "stock": 3 }]
}`,k={php:`PHP 8 类：属性带可空类型，数组字段用 @var 注释标注泛型`,java:`Java 类：数字统一用 Long / Double，数组用 List<T>`,go:`Go 结构体：字段名导出驼峰，带 json tag 并左对齐`};function A(){let[e,t]=p.useState(``),[n,g]=p.useState(`Root`),[_,v]=p.useState(`php`),y=r(),{output:b,error:x}=p.useMemo(()=>{if(!e.trim())return{output:``,error:``};try{return{output:D(e,n,_),error:``}}catch(e){return{output:``,error:e instanceof Error?e.message:`JSON 解析失败`}}},[e,n,_]);return h.jsxs(i,{title:`JSON 转实体类`,description:`把接口返回的 JSON 样例贴进来，直接生成可用的 PHP / Java / Go 实体类`,children:[h.jsxs(a,{title:`JSON 输入`,action:h.jsxs(`div`,{className:`row`,children:[h.jsx(d,{variant:`ghost`,onClick:()=>t(O),children:`填入示例`}),h.jsx(d,{variant:`ghost`,onClick:()=>t(``),children:`清空`})]}),children:[h.jsx(s,{value:e,onChange:t,placeholder:O,rows:10}),h.jsxs(`div`,{className:m.options,children:[h.jsx(c,{label:`根类名`,children:h.jsx(u,{value:n,onChange:g,placeholder:`Root`,ariaLabel:`根类名`,style:{width:150}})}),h.jsx(c,{label:`目标语言`,children:h.jsx(l,{value:_,onChange:v,options:[{value:`php`,label:`PHP`},{value:`java`,label:`Java`},{value:`go`,label:`Go`}]})})]}),h.jsx(`p`,{className:m.hint,children:k[_]}),x&&h.jsxs(`div`,{className:m.error,children:[`✗ `,x]})]}),h.jsx(a,{title:`生成结果`,action:h.jsx(d,{disabled:!b,onClick:async()=>{await f(b)?y(`已复制实体类代码`,`success`):y(`复制失败`,`error`)},children:`复制`}),children:h.jsx(o,{value:b,rows:18,placeholder:`生成的实体类会显示在这里…`})})]})}export{A as default};