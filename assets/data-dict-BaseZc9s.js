import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[],i=(e,t)=>{try{let t=JSON.parse(e);if(!Array.isArray(t))return`请输入 JSON 数组`;let n={};for(let e of t.slice(0,100))if(e&&typeof e==`object`)for(let[t,r]of Object.entries(e))(n[t]||=new Set).add(Array.isArray(r)?`array`:typeof r);return`| 字段 | 类型 |
|------|------|
`+Object.entries(n).map(([e,t])=>`| ${e} | ${[...t].join(`/`)} |`).join(`
`)}catch{return`JSON 解析失败`}};function a(){return n.jsx(e,{description:`从 JSON 推断字段类型生成数据字典。`,fields:r,transform:i})}export{a as default};