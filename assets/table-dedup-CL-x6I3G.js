import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[],i=(e,t)=>{let n=new Set,r=[];for(let t of e.split(/\r?\n/))n.has(t)||(n.add(t),r.push(t));return r.join(`
`)+`

[删除 ${e.split(/\r?\n/).length-r.length} 行重复]`};function a(){return n.jsx(e,{description:`删除表格中重复的行。`,fields:r,transform:i})}export{a as default};