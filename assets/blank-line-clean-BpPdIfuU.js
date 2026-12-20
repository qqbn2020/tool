import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[{key:`mode`,label:`处理方式`,def:`remove`,options:[{value:`remove`,label:`删除所有空行`},{value:`merge`,label:`合并连续空行为一个`}]}],i=(e,t)=>t.mode===`merge`?e.replace(/\n{2,}/g,`

`):e.split(/\r?\n/).filter(e=>e.trim().length>0).join(`
`);function a(){return n.jsx(e,{description:`删除空行或合并连续空行。`,fields:r,transform:i})}export{a as default};