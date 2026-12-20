import{t as e}from"./TextTool-tTyv5Dbd.js";import{o as t}from"./lib--CUtwfId.js";import{i as n}from"./index-CbXG_JFM.js";var r=n(),i=[],a=(e,n)=>{let r=e.replace(/\/\*[\s\S]*?\*\//g,``).replace(/\/\/.*$/gm,``).replace(/\s+/g,` `).trim();return`压缩前: ${e.length} 字符 ${e.split(/\r?\n/).length} 行
压缩后: ${r.length} 字符
节省: ${t(e.length?1-r.length/e.length:0,2)}

[压缩后代码]
${r}`};function o(){return r.jsx(e,{description:`对比代码压缩前后的体积。`,fields:i,transform:a})}export{o as default};