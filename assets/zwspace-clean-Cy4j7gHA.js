import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[],i=(e,t)=>{let n=e.length,r=e.replace(/[\u200B-\u200F\u2060\uFEFF\u200B-\u200D]/g,``);return`${r}

[已清除 ${n-r.length} 个不可见字符]`};function a(){return n.jsx(e,{description:`清除文本中的零宽字符与不可见字符。`,fields:r,transform:i})}export{a as default};