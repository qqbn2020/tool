import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[],i=(e,t)=>{let n={};for(let t of e.split(/\r?\n/).filter(e=>e.trim()))n[t]=(n[t]||0)+1;return Object.entries(n).sort((e,t)=>t[1]-e[1]).map(([e,t])=>`${t}	${e}`).join(`
`)+`

[唯一值 ${Object.keys(n).length} 个]`};function a(){return n.jsx(e,{description:`列出数据中的唯一值及出现次数。`,fields:r,transform:i})}export{a as default};