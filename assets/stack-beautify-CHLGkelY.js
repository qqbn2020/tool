import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[],i=(e,t)=>e.replace(/at\s+/g,`
  at `).split(/\r?\n/).map(e=>e.trim()).filter(Boolean).join(`
`);function a(){return n.jsx(e,{description:`把压缩的错误堆栈整理成可读格式。`,fields:r,transform:i})}export{a as default};