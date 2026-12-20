import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[],i=(e,t)=>{let n={};return e.replace(/\[(\d+)\]/g,(e,t)=>(n[t]||(n[t]=Object.keys(n).length+1),`[${n[t]}]`))+`

[重编号映射]
`+Object.entries(n).map(([e,t])=>`${e} → ${t}`).join(`
`)};function a(){return n.jsx(e,{description:`重新编号文中的脚注引用。`,fields:r,transform:i})}export{a as default};