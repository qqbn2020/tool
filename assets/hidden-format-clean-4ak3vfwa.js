import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[],i=(e,t)=>{let n=e.replace(/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g,``).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,``);return`${n}

[已清除 ${e.length-n.length} 个隐藏字符]`};function a(){return n.jsx(e,{description:`清除文本中的隐藏格式与不可见字符。`,fields:r,transform:i})}export{a as default};