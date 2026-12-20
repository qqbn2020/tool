import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[],i=(e,t)=>{let[n=``,r=``]=e.split(/\r?\n/),i=e=>e.toLowerCase().replace(/[\s\p{P}]/gu,``);return`原文A: ${n}
原文B: ${r}
标准化后相同: ${i(n)===i(r)?`是 ✓`:`否`}
标准化A: ${i(n)}
标准化B: ${i(r)}`};function a(){return n.jsx(e,{description:`忽略大小写、空格与标点的文本对比。`,fields:r,transform:i})}export{a as default};